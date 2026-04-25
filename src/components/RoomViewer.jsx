import { useEffect, useRef, useState, useCallback } from "react";
import * as THREE from "three";
import { buildRoom } from "../builders/roomBuilder";
import { buildLighting } from "../builders/lightingBuilder";
import { loadFurnitureModel } from "../builders/modelLoader";
import TransformControls from "./TransformControls";
import "./RoomViewer.css";

export default function RoomViewer({ roomData, furnitureList = [], onFurnitureUpdate }) {
  const mountRef = useRef(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isDraggingFurniture, setIsDraggingFurniture] = useState(false);
  const [selectedFurniture, setSelectedFurniture] = useState(null);
  const [furnitureState, setFurnitureState] = useState(null);
  
  const furnitureGroupsRef = useRef([]);
  const raycasterRef = useRef(new THREE.Raycaster());
  const planeRef = useRef(null);
  const sceneRef = useRef(null);
  const outlineRef = useRef(null);
  const cameraRef = useRef(null);
  const rendererRef = useRef(null);
  const updateTimeoutRef = useRef(null);
  const previousFurnitureIdsRef = useRef(new Set());
  const furnitureListRef = useRef(furnitureList);

  // Keep furniture list ref updated
  useEffect(() => {
    furnitureListRef.current = furnitureList;
  }, [furnitureList]);

  console.log('🎨 RoomViewer render - furniture count:', furnitureList.length);

  const updateFurnitureState = useCallback((furniture) => {
    if (!furniture) {
      setFurnitureState(null);
      return;
    }

    setFurnitureState({
      position: {
        x: furniture.position.x,
        y: furniture.position.y,
        z: furniture.position.z
      },
      rotation: furniture.rotation.y,
      scale: furniture.scale.x
    });
  }, []);

  const updateOutline = useCallback((furniture) => {
    if (!furniture || !outlineRef.current) return;
    
    const box = new THREE.Box3().setFromObject(furniture);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    
    outlineRef.current.scale.set(size.x * 1.1, size.y * 1.1, size.z * 1.1);
    outlineRef.current.position.copy(center);
    outlineRef.current.rotation.y = furniture.rotation.y;
    outlineRef.current.visible = true;
  }, []);

  // Initialize scene once
  useEffect(() => {
    console.log('🎬 Initializing 3D scene');
    const el = mountRef.current;
    if (!el) return;

    let raf;
    const w = el.offsetWidth || 700;
    const h = el.offsetHeight || 600;

    // Create renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0xFAF8F5);
    el.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Create scene
    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0xFAF8F5, 15, 30);
    sceneRef.current = scene;

    // Create camera
    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 60);
    cameraRef.current = camera;

    // Build room and lighting
    buildLighting(scene);
    buildRoom(scene, roomData);

    // Create drag plane
    const planeGeometry = new THREE.PlaneGeometry(20, 20);
    const planeMaterial = new THREE.MeshBasicMaterial({ 
      visible: false,
      side: THREE.DoubleSide 
    });
    const plane = new THREE.Mesh(planeGeometry, planeMaterial);
    plane.rotation.x = -Math.PI / 2;
    plane.position.y = 0;
    scene.add(plane);
    planeRef.current = plane;

    // Create selection outline
    const outlineGeometry = new THREE.BoxGeometry(1, 1, 1);
    const outlineMaterial = new THREE.MeshBasicMaterial({
      color: 0xD4A574,
      wireframe: true,
      transparent: true,
      opacity: 0.8
    });
    const outline = new THREE.Mesh(outlineGeometry, outlineMaterial);
    outline.visible = false;
    scene.add(outline);
    outlineRef.current = outline;

    // Camera setup
    let theta = 0.45;
    let phi = 0.55;
    const radius = 10;

    const updateCamera = () => {
      camera.position.set(
        radius * Math.sin(theta) * Math.cos(phi),
        radius * Math.sin(phi) + 0.5,
        radius * Math.cos(theta) * Math.cos(phi)
      );
      camera.lookAt(0, 0.8, -0.5);
    };
    updateCamera();

    // Interaction state
    let isDraggingObject = false;
    let isOrbitDragging = false;
    let dragOffset = new THREE.Vector3();
    let lastX = 0;
    let lastY = 0;
    let selectedGroup = null;

    const getMousePosition = (event) => {
      const rect = renderer.domElement.getBoundingClientRect();
      return {
        x: ((event.clientX - rect.left) / rect.width) * 2 - 1,
        y: -((event.clientY - rect.top) / rect.height) * 2 + 1
      };
    };

    const checkFurnitureIntersection = (mousePos) => {
      if (furnitureGroupsRef.current.length === 0) return null;
      
      raycasterRef.current.setFromCamera(mousePos, camera);
      
      for (const group of furnitureGroupsRef.current) {
        const intersects = raycasterRef.current.intersectObjects(group.children, true);
        if (intersects.length > 0) {
          return { group, intersection: intersects[0] };
        }
      }
      
      return null;
    };

    const updateOutline = (furniture) => {
      if (!furniture || !outlineRef.current) return;
      
      const box = new THREE.Box3().setFromObject(furniture);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);
      
      outlineRef.current.scale.set(size.x * 1.1, size.y * 1.1, size.z * 1.1);
      outlineRef.current.position.copy(center);
      outlineRef.current.rotation.y = furniture.rotation.y;
      outlineRef.current.visible = true;
    };

    const onMouseDown = (e) => {
      const mousePos = getMousePosition(e);
      const result = checkFurnitureIntersection(mousePos);
      
      if (result) {
        console.log('🖱️ Selected furniture:', result.group.userData.furnitureId);
        isDraggingObject = true;
        selectedGroup = result.group;
        setIsDraggingFurniture(true);
        setSelectedFurniture(selectedGroup);
        updateFurnitureState(selectedGroup);
        updateOutline(selectedGroup);
        
        raycasterRef.current.setFromCamera(mousePos, camera);
        const planeIntersects = raycasterRef.current.intersectObject(planeRef.current);
        if (planeIntersects.length > 0) {
          dragOffset.copy(planeIntersects[0].point).sub(selectedGroup.position);
        }
        
        renderer.domElement.style.cursor = "grabbing";
      } else {
        isOrbitDragging = true;
        lastX = e.clientX;
        lastY = e.clientY;
        renderer.domElement.style.cursor = "grabbing";
      }
    };

    const onMouseUp = () => {
      // Save ALL transforms after dragging (not just position!)
      if (isDraggingObject && selectedGroup && onFurnitureUpdate) {
        console.log('💾 Saving ALL transforms for:', selectedGroup.userData.furnitureId);
        console.log('  Current furniture list length:', furnitureListRef.current.length);
        const updatedList = furnitureListRef.current.map(f => {
          if (f.id === selectedGroup.userData.furnitureId) {
            console.log('  ✅ Found and updating furniture:', f.id);
            return {
              ...f,
              placement: {
                ...f.placement,
                x: selectedGroup.position.x,
                y: selectedGroup.position.y,
                z: selectedGroup.position.z,
                rotationY: selectedGroup.rotation.y,
                scale: selectedGroup.scale.x
              }
            };
          }
          return f;
        });
        console.log('  Updated list length:', updatedList.length);
        onFurnitureUpdate(updatedList);
      }
      
      isDraggingObject = false;
      isOrbitDragging = false;
      setIsDraggingFurniture(false);
      renderer.domElement.style.cursor = "grab";
    };

    const onMouseMove = (e) => {
      const mousePos = getMousePosition(e);
      
      if (isDraggingObject && selectedGroup) {
        raycasterRef.current.setFromCamera(mousePos, camera);
        const planeIntersects = raycasterRef.current.intersectObject(planeRef.current);
        
        if (planeIntersects.length > 0) {
          const newPos = planeIntersects[0].point.sub(dragOffset);
          
          newPos.x = Math.max(-8, Math.min(8, newPos.x));
          newPos.z = Math.max(-8, Math.min(8, newPos.z));
          
          selectedGroup.position.x = newPos.x;
          selectedGroup.position.z = newPos.z;
          
          updateFurnitureState(selectedGroup);
          updateOutline(selectedGroup);
        }
      } else if (isOrbitDragging) {
        theta -= (e.clientX - lastX) * 0.007;
        phi = Math.max(0.12, Math.min(1.3, phi + (e.clientY - lastY) * 0.006));
        lastX = e.clientX;
        lastY = e.clientY;
        updateCamera();
      } else {
        const result = checkFurnitureIntersection(mousePos);
        renderer.domElement.style.cursor = result ? "move" : "grab";
      }
    };

    renderer.domElement.style.cursor = "grab";
    renderer.domElement.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mouseup", onMouseUp);
    window.addEventListener("mousemove", onMouseMove);

    const handleResize = () => {
      const newW = el.offsetWidth;
      const newH = el.offsetHeight;
      camera.aspect = newW / newH;
      camera.updateProjectionMatrix();
      renderer.setSize(newW, newH);
    };
    window.addEventListener("resize", handleResize);

    // Render loop
    const animate = () => {
      raf = requestAnimationFrame(animate);
      renderer.render(scene, camera);
    };
    animate();

    // Cleanup
    return () => {
      console.log('🧹 Cleaning up scene');
      cancelAnimationFrame(raf);
      renderer.domElement.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mouseup", onMouseUp);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("resize", handleResize);
      renderer.dispose();
      if (el.contains(renderer.domElement)) {
        el.removeChild(renderer.domElement);
      }
    };
  }, [roomData]);

  // Load furniture separately (doesn't recreate scene)
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    // Check if only transforms changed (no add/remove)
    const currentIds = new Set(furnitureList.map(f => f.id));
    const previousIds = previousFurnitureIdsRef.current;
    
    console.log('📊 Checking furniture changes:');
    console.log('  Current IDs:', Array.from(currentIds));
    console.log('  Previous IDs:', Array.from(previousIds));
    console.log('  Groups in scene:', furnitureGroupsRef.current.length);
    
    const idsMatch = currentIds.size === previousIds.size &&
                     currentIds.size > 0 &&
                     [...currentIds].every(id => previousIds.has(id));
    
    if (idsMatch && furnitureGroupsRef.current.length > 0) {
      // Only transforms changed - update existing objects without reloading
      console.log('🔄 Updating transforms only (no reload)');
      
      furnitureList.forEach(furniture => {
        const group = furnitureGroupsRef.current.find(g => g.userData.furnitureId === furniture.id);
        if (group) {
          console.log('  ✏️ Updating:', furniture.id, 'scale:', furniture.placement.scale || 1);
          // Update transforms
          group.position.set(
            furniture.placement.x || 0,
            furniture.placement.y || 0,
            furniture.placement.z || 0
          );
          group.rotation.y = furniture.placement.rotationY || 0;
          const scale = furniture.placement.scale || 1;
          group.scale.set(scale, scale, scale);
        } else {
          console.log('  ⚠️ Group not found for:', furniture.id);
        }
      });
      
      return;
    }

    // Furniture was added or removed - full reload needed
    console.log('🪑 Full furniture reload - count:', furnitureList.length);
    
    // Update previous IDs
    previousFurnitureIdsRef.current = currentIds;

    // Remove old furniture
    furnitureGroupsRef.current.forEach(group => {
      console.log('  ❌ Removing:', group.userData.furnitureId);
      scene.remove(group);
    });
    furnitureGroupsRef.current = [];

    // Load new furniture
    if (furnitureList.length > 0) {
      setIsLoading(true);
      
      Promise.all(
        furnitureList.map(async (furniture) => {
          try {
            console.log('  ➕ Loading:', furniture.id, 'scale:', furniture.placement.scale || 1);
            const furnitureGroup = await loadFurnitureModel(furniture.analysis);
            
            // Set position
            furnitureGroup.position.set(
              furniture.placement.x || 0,
              furniture.placement.y || 0,
              furniture.placement.z || 0
            );
            
            // Set rotation
            furnitureGroup.rotation.y = furniture.placement.rotationY || 0;
            
            // Set scale
            const scale = furniture.placement.scale || 1;
            furnitureGroup.scale.set(scale, scale, scale);
            
            furnitureGroup.userData.furnitureId = furniture.id;
            furnitureGroup.userData.draggable = true;
            
            scene.add(furnitureGroup);
            console.log('    ✅ Added with scale:', scale);
            return furnitureGroup;
          } catch (error) {
            console.error("Error loading furniture:", error);
            return null;
          }
        })
      ).then(groups => {
        furnitureGroupsRef.current = groups.filter(g => g !== null);
        console.log('  ✅ All furniture loaded. Total:', furnitureGroupsRef.current.length);
        setIsLoading(false);
      });
    } else {
      // No furniture - clear the scene
      setIsLoading(false);
    }
  }, [furnitureList]);

  // Debounced update function
  const debouncedUpdate = useCallback((furnitureId, updates) => {
    if (updateTimeoutRef.current) {
      clearTimeout(updateTimeoutRef.current);
    }
    
    updateTimeoutRef.current = setTimeout(() => {
      if (onFurnitureUpdate) {
        const updatedList = furnitureListRef.current.map(f => {
          if (f.id === furnitureId) {
            return {
              ...f,
              placement: {
                ...f.placement,
                ...updates
              }
            };
          }
          return f;
        });
        onFurnitureUpdate(updatedList);
      }
    }, 100);
  }, [onFurnitureUpdate]);

  // Transform control handlers
  const handleRotate = useCallback((radians) => {
    if (selectedFurniture) {
      console.log('🔄 Rotating to:', radians);
      selectedFurniture.rotation.y = radians;
      updateFurnitureState(selectedFurniture);
      updateOutline(selectedFurniture);
      
      debouncedUpdate(selectedFurniture.userData.furnitureId, {
        rotationY: radians
      });
    }
  }, [selectedFurniture, debouncedUpdate, updateFurnitureState, updateOutline]);

  const handleScale = useCallback((axis, value) => {
    if (selectedFurniture) {
      console.log('📏 Scaling to:', value);
      selectedFurniture.scale.set(value, value, value);
      updateFurnitureState(selectedFurniture);
      updateOutline(selectedFurniture);
      
      debouncedUpdate(selectedFurniture.userData.furnitureId, {
        scale: value
      });
    }
  }, [selectedFurniture, debouncedUpdate, updateFurnitureState, updateOutline]);

  const handlePositionY = useCallback((value) => {
    if (selectedFurniture) {
      console.log('⬆️ Setting Y position to:', value);
      selectedFurniture.position.y = value;
      updateFurnitureState(selectedFurniture);
      updateOutline(selectedFurniture);
      
      debouncedUpdate(selectedFurniture.userData.furnitureId, {
        y: value
      });
    }
  }, [selectedFurniture, debouncedUpdate, updateFurnitureState, updateOutline]);

  const handleDelete = () => {
    if (selectedFurniture && sceneRef.current && onFurnitureUpdate) {
      console.log('🗑️ Deleting furniture:', selectedFurniture.userData.furnitureId);
      sceneRef.current.remove(selectedFurniture);
      furnitureGroupsRef.current = furnitureGroupsRef.current.filter(g => g !== selectedFurniture);
      
      const updatedList = furnitureList.filter(f => f.id !== selectedFurniture.userData.furnitureId);
      onFurnitureUpdate(updatedList);
      
      setSelectedFurniture(null);
      setFurnitureState(null);
      if (outlineRef.current) {
        outlineRef.current.visible = false;
      }
    }
  };

  const handleDeselect = () => {
    console.log('❌ Deselecting furniture');
    setSelectedFurniture(null);
    setFurnitureState(null);
    if (outlineRef.current) {
      outlineRef.current.visible = false;
    }
  };

  return (
    <div className="room-viewer-wrapper">
      <div ref={mountRef} className="room-viewer-canvas" />
      
      {isLoading && (
        <div className="viewer-loading">
          <div className="loading-spinner-small"></div>
          <span>Loading furniture models...</span>
        </div>
      )}
      
      {selectedFurniture && furnitureState && (
        <div className="transform-controls-overlay">
          <TransformControls
            selectedFurniture={furnitureState}
            onRotate={handleRotate}
            onScale={handleScale}
            onPositionY={handlePositionY}
            onDelete={handleDelete}
            onDeselect={handleDeselect}
          />
        </div>
      )}
      
      <div className="viewer-controls-hint">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path d="M8 2V14M2 8H14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
        </svg>
        {isDraggingFurniture ? "Moving furniture..." : selectedFurniture ? "Furniture selected • Use controls to transform" : "Click furniture to select • Drag background to rotate"}
      </div>
    </div>
  );
}

// Made with Bob
