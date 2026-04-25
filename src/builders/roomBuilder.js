import * as THREE from "three";
import { safeColor, getFloorColor } from "../utils/colorUtils";

export const buildRoom = (scene, roomData = {}) => {
  const wallColor = safeColor(roomData.wallColor, "wall");
  const floorColor = getFloorColor(roomData.floorType);

  // ── Materials ──────────────────────────────────────────────────────────────
  const wallMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color(wallColor),
    roughness: 0.92,
    metalness: 0,
  });

  const floorMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color(floorColor),
    roughness: 0.85,
    metalness: 0,
  });

  // ── Floor ──────────────────────────────────────────────────────────────────
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 7),
    floorMaterial
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0;
  floor.receiveShadow = true;
  scene.add(floor);

  // ── Back wall ──────────────────────────────────────────────────────────────
  const backWall = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 4),
    wallMaterial
  );
  backWall.position.set(0, 2, -3.5);
  backWall.receiveShadow = true;
  scene.add(backWall);

  // ── Left wall ──────────────────────────────────────────────────────────────
  const leftWall = new THREE.Mesh(
    new THREE.PlaneGeometry(7, 4),
    wallMaterial.clone()
  );
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-4, 2, 0);
  leftWall.receiveShadow = true;
  scene.add(leftWall);

  // ── Right wall ─────────────────────────────────────────────────────────────
  const rightWall = new THREE.Mesh(
    new THREE.PlaneGeometry(7, 4),
    wallMaterial.clone()
  );
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(4, 2, 0);
  rightWall.receiveShadow = true;
  scene.add(rightWall);

  // ── Subtle floor grid ──────────────────────────────────────────────────────
  const grid = new THREE.GridHelper(8, 8, 0xa89070, 0xa89070);
  grid.material.opacity = 0.15;
  grid.material.transparent = true;
  grid.position.y = 0.001;
  scene.add(grid);
};