import { useEffect, useRef, useState } from "react";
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

  const updateFurnitureState = (furniture) => {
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
  };

  // Initialize scene once
  useEffect(() => {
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

    // Remove old furniture
    furnitureGroupsRef.current.forEach(group => {
      scene.remove(group);
    });
    furnitureGroupsRef.current = [];

    // Load new furniture
    if (furnitureList.length > 0) {
      setIsLoading(true);
      
      Promise.all(
        furnitureList.map(async (furniture) => {
          try {
            const furnitureGroup = await loadFurnitureModel(furniture.analysis);
            
            furnitureGroup.position.set(
              furniture.placement.x || 0,
              0,
              furniture.placement.z || 0
            );
            
            furnitureGroup.rotation.y = furniture.placement.rotationY || 0;
            furnitureGroup.scale.set(1, 1, 1);
            furnitureGroup.userData.furnitureId = furniture.id;
            furnitureGroup.userData.draggable = true;
            
            scene.add(furnitureGroup);
            return furnitureGroup;
          } catch (error) {
            console.error("Error loading furniture:", error);
            return null;
          }
        })
      ).then(groups => {
        furnitureGroupsRef.current = groups.filter(g => g !== null);
        setIsLoading(false);
      });
    }
  }, [furnitureList]);

  // Transform control handlers
  const handleRotate = (radians) => {
    if (selectedFurniture) {
      selectedFurniture.rotation.y = radians;
      updateFurnitureState(selectedFurniture);
      updateOutline(selectedFurniture);
      
      // Update furniture list
      if (onFurnitureUpdate) {
        const updatedList = furnitureList.map(f => {
          if (f.id === selectedFurniture.userData.furnitureId) {
            return {
              ...f,
              placement: {
                ...f.placement,
                rotationY: radians
              }
            };
          }
          return f;
        });
        onFurnitureUpdate(updatedList);
      }
    }
  };

  const handleScale = (axis, value) => {
    if (selectedFurniture) {
      selectedFurniture.scale.set(value, value, value);
      updateFurnitureState(selectedFurniture);
      updateOutline(selectedFurniture);
    }
  };

  const handlePositionY = (value) => {
    if (selectedFurniture) {
      selectedFurniture.position.y = value;
      updateFurnitureState(selectedFurniture);
      updateOutline(selectedFurniture);
      
      // Update furniture list
      if (onFurnitureUpdate) {
        const updatedList = furnitureList.map(f => {
          if (f.id === selectedFurniture.userData.furnitureId) {
            return {
              ...f,
              placement: {
                ...f.placement,
                y: value
              }
            };
          }
          return f;
        });
        onFurnitureUpdate(updatedList);
      }
    }
  };

  const handleDelete = () => {
    if (selectedFurniture && sceneRef.current && onFurnitureUpdate) {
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
