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

  // Check if we have wall data for custom room shapes
  if (roomData.walls && roomData.walls.length > 0) {
    buildCustomRoom(scene, roomData, wallMaterial, floorMaterial);
  } else {
    // Fallback to default rectangular room
    buildDefaultRoom(scene, wallMaterial, floorMaterial);
  }
};

// Build room from wall data (supports any shape)
const buildCustomRoom = (scene, roomData, wallMaterial, floorMaterial) => {
  const walls = roomData.walls;
  const height = roomData.dimensions?.height || 2.7;
  const wallColor = safeColor(roomData.wallColor, "wall");

  // ── Build floor from wall perimeter ────────────────────────────────────────
  const floorShape = new THREE.Shape();
  
  if (walls.length > 0) {
    const firstWall = walls[0];
    floorShape.moveTo(firstWall.start[0], firstWall.start[1]);
    
    walls.forEach(wall => {
      floorShape.lineTo(wall.end[0], wall.end[1]);
    });
    
    floorShape.closePath();
  }

  const floorGeometry = new THREE.ShapeGeometry(floorShape);
  const floor = new THREE.Mesh(floorGeometry, floorMaterial);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0;
  floor.receiveShadow = true;
  scene.add(floor);

  // ── Build walls ────────────────────────────────────────────────────────────
  walls.forEach((wall, index) => {
    const start = new THREE.Vector3(wall.start[0], 0, wall.start[1]);
    const end = new THREE.Vector3(wall.end[0], 0, wall.end[1]);
    
    const wallLength = start.distanceTo(end);
    const wallGeometry = new THREE.PlaneGeometry(wallLength, height);
    const wallMesh = new THREE.Mesh(wallGeometry, wallMaterial.clone());
    
    // Position wall
    const midpoint = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
    wallMesh.position.set(midpoint.x, height / 2, midpoint.z);
    
    // Rotate wall to face inward
    const direction = new THREE.Vector3().subVectors(end, start);
    const angle = Math.atan2(direction.z, direction.x);
    wallMesh.rotation.y = -angle + Math.PI / 2;
    
    wallMesh.receiveShadow = true;
    wallMesh.castShadow = true;
    
    // Add window or door if specified
    if (wall.hasWindow) {
      addWindow(scene, wallMesh, midpoint, angle, height);
    }
    if (wall.hasDoor) {
      addDoor(scene, wallMesh, midpoint, angle, height);
    }
    
    scene.add(wallMesh);
  });

  // ── Add ceiling (optional, for enclosed feeling) ───────────────────────────
  const ceilingGeometry = new THREE.ShapeGeometry(floorShape);
  const ceilingMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color(wallColor).multiplyScalar(0.95),
    roughness: 0.9,
    metalness: 0,
    side: THREE.BackSide
  });
  const ceiling = new THREE.Mesh(ceilingGeometry, ceilingMaterial);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = height;
  ceiling.receiveShadow = true;
  scene.add(ceiling);

  // ── Add subtle floor grid ──────────────────────────────────────────────────
  const dimensions = roomData.dimensions || { width: 8, depth: 7 };
  const gridSize = Math.max(dimensions.width, dimensions.depth);
  const grid = new THREE.GridHelper(gridSize, Math.ceil(gridSize), 0xa89070, 0xa89070);
  grid.material.opacity = 0.15;
  grid.material.transparent = true;
  grid.position.y = 0.001;
  scene.add(grid);
};

// Fallback: Build default rectangular room
const buildDefaultRoom = (scene, wallMaterial, floorMaterial) => {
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

// Add window to wall
const addWindow = (scene, wall, position, angle, wallHeight) => {
  const windowWidth = 1.2;
  const windowHeight = 1.0;
  const windowGeometry = new THREE.PlaneGeometry(windowWidth, windowHeight);
  const windowMaterial = new THREE.MeshStandardMaterial({
    color: 0x87CEEB,
    transparent: true,
    opacity: 0.3,
    roughness: 0.1,
    metalness: 0.5,
  });
  
  const windowMesh = new THREE.Mesh(windowGeometry, windowMaterial);
  windowMesh.position.copy(position);
  windowMesh.position.y = wallHeight / 2 + 0.3;
  windowMesh.rotation.y = -angle + Math.PI / 2;
  
  // Offset slightly from wall
  const offset = new THREE.Vector3(0, 0, 0.02);
  offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), windowMesh.rotation.y);
  windowMesh.position.add(offset);
  
  scene.add(windowMesh);
};

// Add door to wall
const addDoor = (scene, wall, position, angle, wallHeight) => {
  const doorWidth = 0.9;
  const doorHeight = 2.0;
  const doorGeometry = new THREE.PlaneGeometry(doorWidth, doorHeight);
  const doorMaterial = new THREE.MeshStandardMaterial({
    color: 0x8B4513,
    roughness: 0.7,
    metalness: 0.1,
  });
  
  const doorMesh = new THREE.Mesh(doorGeometry, doorMaterial);
  doorMesh.position.copy(position);
  doorMesh.position.y = doorHeight / 2;
  doorMesh.rotation.y = -angle + Math.PI / 2;
  
  // Offset slightly from wall
  const offset = new THREE.Vector3(0, 0, 0.01);
  offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), doorMesh.rotation.y);
  doorMesh.position.add(offset);
  
  scene.add(doorMesh);
};

// Made with Bob
