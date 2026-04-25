import { useEffect, useRef } from "react";
import * as THREE from "three";
import { buildRoom } from "../builders/roomBuilder";
import { buildLighting } from "../builders/lightingBuilder";

export default function RoomViewer({ roomData }) {
  const mountRef = useRef(null);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    let renderer, raf;
    let cleanup = () => {};

    // Small delay ensures the container has laid out
    // so offsetWidth/offsetHeight return correct values
    const timer = setTimeout(() => {
      const w = el.offsetWidth || 700;
      const h = el.offsetHeight || 440;

      // ── Renderer ───────────────────────────────────────────────────────────
      renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setSize(w, h);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.setClearColor(0x0e0c0a);
      el.appendChild(renderer.domElement);

      // ── Scene ──────────────────────────────────────────────────────────────
      const scene = new THREE.Scene();

      // ── Camera ─────────────────────────────────────────────────────────────
      const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 60);

      // ── Build room and lighting ────────────────────────────────────────────
      buildLighting(scene);
      buildRoom(scene, roomData);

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

      // ── Mouse orbit controls ───────────────────────────────────────────────
      let isDragging = false;
      let lastX = 0;
      let lastY = 0;

      const onMouseDown = (e) => {
        isDragging = true;
        lastX = e.clientX;
        lastY = e.clientY;
        renderer.domElement.style.cursor = "grabbing";
      };

      const onMouseUp = () => {
        isDragging = false;
        renderer.domElement.style.cursor = "grab";
      };

      const onMouseMove = (e) => {
        if (!isDragging) return;
        theta -= (e.clientX - lastX) * 0.007;
        phi = Math.max(0.12, Math.min(1.3, phi + (e.clientY - lastY) * 0.006));
        lastX = e.clientX;
        lastY = e.clientY;
        updateCamera();
      };

      // ── Touch orbit controls ───────────────────────────────────────────────
      let lastTouchX = 0;
      let lastTouchY = 0;

      const onTouchStart = (e) => {
        lastTouchX = e.touches[0].clientX;
        lastTouchY = e.touches[0].clientY;
      };

      const onTouchMove = (e) => {
        theta -= (e.touches[0].clientX - lastTouchX) * 0.007;
        phi = Math.max(0.12, Math.min(1.3, phi + (e.touches[0].clientY - lastTouchY) * 0.006));
        lastTouchX = e.touches[0].clientX;
        lastTouchY = e.touches[0].clientY;
        updateCamera();
      };

      renderer.domElement.style.cursor = "grab";
      renderer.domElement.addEventListener("mousedown", onMouseDown);
      renderer.domElement.addEventListener("touchstart", onTouchStart);
      window.addEventListener("mouseup", onMouseUp);
      window.addEventListener("mousemove", onMouseMove);
      window.addEventListener("touchmove", onTouchMove);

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
  }, [roomData]);

  return (
    <div
      ref={mountRef}
      style={{
        width: "100%",
        height: "440px",
        borderRadius: 16,
        overflow: "hidden",
        background: "#0E0C0A",
      }}
    />
  );
}