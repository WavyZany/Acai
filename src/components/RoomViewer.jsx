import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { buildRoom } from "../builders/roomBuilder";
import { buildLighting } from "../builders/lightingBuilder";
import { loadFurnitureModel } from "../builders/modelLoader";
import "./RoomViewer.css";

export default function RoomViewer({ roomData, furnitureData, placement }) {
  const mountRef = useRef(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isDraggingFurniture, setIsDraggingFurniture] = useState(false);
  const furnitureGroupRef = useRef(null);
  const raycasterRef = useRef(new THREE.Raycaster());
  const planeRef = useRef(null);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    let renderer, raf, scene, camera;
    let cleanup = () => {};

    // Small delay ensures the container has laid out
    const timer = setTimeout(async () => {
      const w = el.offsetWidth || 700;
      const h = el.offsetHeight || 600;

      // ── Renderer ───────────────────────────────────────────────────────────
      renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setSize(w, h);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.setClearColor(0xFAF8F5);
      el.appendChild(renderer.domElement);

      // ── Scene ──────────────────────────────────────────────────────────────
      scene = new THREE.Scene();
      scene.fog = new THREE.Fog(0xFAF8F5, 15, 30);

      // ── Camera ─────────────────────────────────────────────────────────────
      camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 60);

      // ── Build room and lighting ────────────────────────────────────────────
      buildLighting(scene);
      buildRoom(scene, roomData);

      // ── Create invisible plane for furniture dragging ──────────────────────
      const planeGeometry = new THREE.PlaneGeometry(8, 7);
      const planeMaterial = new THREE.MeshBasicMaterial({ 
        visible: false,
        side: THREE.DoubleSide 
      });
      const plane = new THREE.Mesh(planeGeometry, planeMaterial);
      plane.rotation.x = -Math.PI / 2;
      plane.position.y = 0;
      scene.add(plane);
      planeRef.current = plane;

      // ── Load and place furniture ───────────────────────────────────────────
      if (furnitureData && placement) {
        setIsLoading(true);
        try {
          const furnitureGroup = await loadFurnitureModel(furnitureData);
          
          // Position furniture based on placement data
          furnitureGroup.position.set(
            placement.x || 0,
            0,
            placement.z || 0
          );
          
          // Apply rotation
          furnitureGroup.rotation.y = placement.rotationY || 0;
          
          // Add user data for raycasting
          furnitureGroup.userData.draggable = true;
          
          scene.add(furnitureGroup);
          furnitureGroupRef.current = furnitureGroup;
          
          console.log("Furniture placed at:", furnitureGroup.position);
        } catch (error) {
          console.error("Error loading furniture:", error);
        } finally {
          setIsLoading(false);
        }
      }

      // ── Camera orbit via spherical coordinates ─────────────────────────────
      let theta = 0.45;  // horizontal angle
      let phi = 0.55;    // vertical angle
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

      // ── Furniture dragging state ───────────────────────────────────────────
      let isDraggingObject = false;
      let dragOffset = new THREE.Vector3();

      // ── Mouse/Touch handlers ───────────────────────────────────────────────
      let isOrbitDragging = false;
      let lastX = 0;
      let lastY = 0;

      const getMousePosition = (event) => {
        const rect = renderer.domElement.getBoundingClientRect();
        return {
          x: ((event.clientX - rect.left) / rect.width) * 2 - 1,
          y: -((event.clientY - rect.top) / rect.height) * 2 + 1
        };
      };

      const checkFurnitureIntersection = (mousePos) => {
        if (!furnitureGroupRef.current) return null;
        
        raycasterRef.current.setFromCamera(mousePos, camera);
        const intersects = raycasterRef.current.intersectObjects(
          furnitureGroupRef.current.children, 
          true
        );
        
        return intersects.length > 0 ? intersects[0] : null;
      };

      const onMouseDown = (e) => {
        const mousePos = getMousePosition(e);
        const intersection = checkFurnitureIntersection(mousePos);
        
        if (intersection && furnitureGroupRef.current) {
          // Start dragging furniture
          isDraggingObject = true;
          setIsDraggingFurniture(true);
          
          // Calculate offset between click point and furniture position
          raycasterRef.current.setFromCamera(mousePos, camera);
          const planeIntersects = raycasterRef.current.intersectObject(planeRef.current);
          if (planeIntersects.length > 0) {
            dragOffset.copy(planeIntersects[0].point).sub(furnitureGroupRef.current.position);
          }
          
          renderer.domElement.style.cursor = "grabbing";
        } else {
          // Start orbit camera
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
        
        if (isDraggingObject && furnitureGroupRef.current) {
          // Drag furniture
          raycasterRef.current.setFromCamera(mousePos, camera);
          const planeIntersects = raycasterRef.current.intersectObject(planeRef.current);
          
          if (planeIntersects.length > 0) {
            const newPos = planeIntersects[0].point.sub(dragOffset);
            
            // Constrain to room bounds (8m x 7m room)
            newPos.x = Math.max(-3.5, Math.min(3.5, newPos.x));
            newPos.z = Math.max(-3, Math.min(3, newPos.z));
            
            furnitureGroupRef.current.position.x = newPos.x;
            furnitureGroupRef.current.position.z = newPos.z;
          }
        } else if (isOrbitDragging) {
          // Orbit camera
          theta -= (e.clientX - lastX) * 0.007;
          phi = Math.max(0.12, Math.min(1.3, phi + (e.clientY - lastY) * 0.006));
          lastX = e.clientX;
          lastY = e.clientY;
          updateCamera();
        } else {
          // Update cursor based on hover
          const intersection = checkFurnitureIntersection(mousePos);
          renderer.domElement.style.cursor = intersection ? "move" : "grab";
        }
      };

      // ── Touch orbit controls ───────────────────────────────────────────────
      let lastTouchX = 0;
      let lastTouchY = 0;

      const onTouchStart = (e) => {
        if (e.touches.length === 1) {
          const touch = e.touches[0];
          const mousePos = getMousePosition(touch);
          const intersection = checkFurnitureIntersection(mousePos);
          
          if (intersection && furnitureGroupRef.current) {
            isDraggingObject = true;
            setIsDraggingFurniture(true);
            
            raycasterRef.current.setFromCamera(mousePos, camera);
            const planeIntersects = raycasterRef.current.intersectObject(planeRef.current);
            if (planeIntersects.length > 0) {
              dragOffset.copy(planeIntersects[0].point).sub(furnitureGroupRef.current.position);
            }
          } else {
            lastTouchX = touch.clientX;
            lastTouchY = touch.clientY;
          }
        }
      };

      const onTouchMove = (e) => {
        if (e.touches.length === 1) {
          const touch = e.touches[0];
          const mousePos = getMousePosition(touch);
          
          if (isDraggingObject && furnitureGroupRef.current) {
            raycasterRef.current.setFromCamera(mousePos, camera);
            const planeIntersects = raycasterRef.current.intersectObject(planeRef.current);
            
            if (planeIntersects.length > 0) {
              const newPos = planeIntersects[0].point.sub(dragOffset);
              newPos.x = Math.max(-3.5, Math.min(3.5, newPos.x));
              newPos.z = Math.max(-3, Math.min(3, newPos.z));
              
              furnitureGroupRef.current.position.x = newPos.x;
              furnitureGroupRef.current.position.z = newPos.z;
            }
          } else {
            theta -= (touch.clientX - lastTouchX) * 0.007;
            phi = Math.max(0.12, Math.min(1.3, phi + (touch.clientY - lastTouchY) * 0.006));
            lastTouchX = touch.clientX;
            lastTouchY = touch.clientY;
            updateCamera();
          }
        }
      };

      const onTouchEnd = () => {
        isDraggingObject = false;
        setIsDraggingFurniture(false);
      };

      renderer.domElement.style.cursor = "grab";
      renderer.domElement.addEventListener("mousedown", onMouseDown);
      renderer.domElement.addEventListener("touchstart", onTouchStart);
      window.addEventListener("mouseup", onMouseUp);
      window.addEventListener("mousemove", onMouseMove);
      window.addEventListener("touchmove", onTouchMove);
      window.addEventListener("touchend", onTouchEnd);

      // ── Handle window resize ───────────────────────────────────────────────
      const handleResize = () => {
        const newW = el.offsetWidth;
        const newH = el.offsetHeight;
        camera.aspect = newW / newH;
        camera.updateProjectionMatrix();
        renderer.setSize(newW, newH);
      };
      window.addEventListener("resize", handleResize);

      // ── Render loop ────────────────────────────────────────────────────────
      const animate = () => {
        raf = requestAnimationFrame(animate);
        renderer.render(scene, camera);
      };
      animate();

      // ── Cleanup ────────────────────────────────────────────────────────────
      cleanup = () => {
        cancelAnimationFrame(raf);
        renderer.domElement.removeEventListener("mousedown", onMouseDown);
        renderer.domElement.removeEventListener("touchstart", onTouchStart);
        window.removeEventListener("mouseup", onMouseUp);
        window.removeEventListener("mousemove", onMouseMove);
        window.removeEventListener("touchmove", onTouchMove);
        window.removeEventListener("touchend", onTouchEnd);
        window.removeEventListener("resize", handleResize);
        renderer.dispose();
        if (el.contains(renderer.domElement)) {
          el.removeChild(renderer.domElement);
        }
      };

    }, 60);

    return () => {
      clearTimeout(timer);
      cleanup();
    };
  }, [roomData, furnitureData, placement]);

  return (
    <div className="room-viewer-wrapper">
      <div ref={mountRef} className="room-viewer-canvas" />
      {isLoading && (
        <div className="viewer-loading">
          <div className="loading-spinner-small"></div>
          <span>Loading furniture model...</span>
        </div>
      )}
      <div className="viewer-controls-hint">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path d="M8 2V14M2 8H14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
        </svg>
        {isDraggingFurniture ? "Moving furniture..." : "Drag furniture to move • Drag background to rotate"}
      </div>
    </div>
  );
}

// Made with Bob
