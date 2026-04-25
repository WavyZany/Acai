import * as THREE from "three";

export const buildLighting = (scene) => {
  // Ambient light — soft warm fill, prevents pitch black shadows
  const ambient = new THREE.AmbientLight(0xfff8f0, 0.5);
  scene.add(ambient);

  // Directional light — simulates sunlight from upper right
  const sun = new THREE.DirectionalLight(0xfff5e8, 1.3);
  sun.position.set(4, 7, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.width = 1024;
  sun.shadow.mapSize.height = 1024;
  sun.shadow.camera.near = 0.1;
  sun.shadow.camera.far = 25;
  sun.shadow.camera.left = -7;
  sun.shadow.camera.right = 7;
  sun.shadow.camera.top = 7;
  sun.shadow.camera.bottom = -7;
  sun.shadow.bias = -0.001;
  scene.add(sun);

  // Fill light — cool blue from opposite direction
  // Prevents shadows from being too harsh
  const fill = new THREE.DirectionalLight(0xc8d8ff, 0.25);
  fill.position.set(-4, 4, -3);
  scene.add(fill);
};