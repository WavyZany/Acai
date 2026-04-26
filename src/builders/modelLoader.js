import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { getModel } from "../constants/modelRegistry";
import { safeColor } from "../utils/colorUtils";

const loader = new GLTFLoader();

// Loads a .glb model, applies color overrides, scales to real dimensions
// Returns a Promise that resolves to a THREE.Group
export const loadFurnitureModel = (furnitureData) => {
  return new Promise((resolve, reject) => {
    const modelEntry = getModel(furnitureData.selectedModel);

    console.log(`Loading model: ${modelEntry.path}`);

    loader.load(
      modelEntry.path,

      // ── On success ──────────────────────────────────────────────────────────
      (gltf) => {
        const group = gltf.scene;

        // Apply color and material overrides to every mesh in the model
        applyMaterialOverrides(group, furnitureData);

        // Scale the model to match AI-estimated real world dimensions
        scaleToFit(group, furnitureData, modelEntry);

        // Position so the base of the model sits exactly on the floor (Y = 0)
        positionOnFloor(group);

        console.log(`Model loaded successfully: ${modelEntry.name}`);
        resolve(group);
      },

      // ── On progress ─────────────────────────────────────────────────────────
      (progress) => {
        if (progress.total > 0) {
          const percent = Math.round((progress.loaded / progress.total) * 100);
          console.log(`Loading ${modelEntry.name}: ${percent}%`);
        }
      },

      // ── On error ────────────────────────────────────────────────────────────
      (error) => {
        console.error(`Failed to load model ${modelEntry.path}:`, error);
        // Resolve with a fallback box instead of rejecting
        // This keeps the app working even if a model file is missing
        const fallback = buildFallbackBox(furnitureData);
        resolve(fallback);
      }
    );
  });
};

// ── Apply color and material properties from Gemini's analysis ──────────────
const applyMaterialOverrides = (group, furnitureData) => {
  const primaryColor = new THREE.Color(
    safeColor(furnitureData.primaryColor, "primary")
  );
  const secondaryColor = new THREE.Color(
    safeColor(furnitureData.secondaryColor, "secondary")
  );

  const roughness = Math.min(1, Math.max(0, furnitureData.roughness ?? 0.75));
  const metalness = Math.min(1, Math.max(0, furnitureData.metalness ?? 0.0));

  group.traverse((node) => {
    if (!node.isMesh) return;

    // Enable shadows on every mesh
    node.castShadow = true;
    node.receiveShadow = true;

    // Clone the material so we don't modify the cached original
    node.material = node.material.clone();

    // Check if the model already has embedded colors/textures
    const hasEmbeddedTexture = node.material.map !== null;
    const hasEmbeddedColor = node.material.color &&
                             !node.material.color.equals(new THREE.Color(0xffffff));

    // If model has its own colors/textures, preserve them
    if (hasEmbeddedTexture || hasEmbeddedColor) {
      console.log(`Preserving embedded materials for: ${node.name || 'mesh'}`);
      // Only update material properties, not colors
      node.material.roughness = roughness;
      node.material.metalness = metalness;
      node.material.needsUpdate = true;
      return;
    }

    // Otherwise, apply Gemini's color analysis
    // Determine if this mesh is a secondary element (legs, frame)
    const name = (node.name || "").toLowerCase();
    const isSecondary =
      name.includes("leg") ||
      name.includes("frame") ||
      name.includes("base") ||
      name.includes("foot") ||
      name.includes("support");

    node.material.color = isSecondary ? secondaryColor : primaryColor;
    node.material.roughness = roughness;
    node.material.metalness = metalness;
    node.material.needsUpdate = true;
  });
};

// ── Scale the model to match real world dimensions from Gemini ──────────────
const scaleToFit = (group, furnitureData, modelEntry) => {
  // First compute the model's natural bounding box
  const box = new THREE.Box3().setFromObject(group);
  const naturalSize = new THREE.Vector3();
  box.getSize(naturalSize);

  // Use AI dimensions if valid, otherwise fall back to registry defaults
  const targetWidth =
    furnitureData.width > 0
      ? furnitureData.width
      : modelEntry.defaultDimensions.width;
  const targetHeight =
    furnitureData.height > 0
      ? furnitureData.height
      : modelEntry.defaultDimensions.height;
  const targetDepth =
    furnitureData.depth > 0
      ? furnitureData.depth
      : modelEntry.defaultDimensions.depth;

  // Compute scale factors for each axis
  const scaleX = naturalSize.x > 0 ? targetWidth / naturalSize.x : 1;
  const scaleY = naturalSize.y > 0 ? targetHeight / naturalSize.y : 1;
  const scaleZ = naturalSize.z > 0 ? targetDepth / naturalSize.z : 1;

  group.scale.set(scaleX, scaleY, scaleZ);

  console.log(`Scaled model to: ${targetWidth}m x ${targetHeight}m x ${targetDepth}m`);
};

// ── Move model so its bottom sits exactly on Y = 0 (the floor) ─────────────
const positionOnFloor = (group) => {
  // Recompute bounding box after scaling
  const box = new THREE.Box3().setFromObject(group);
  const minY = box.min.y;

  // Shift up so the bottom of the model is at Y = 0
  group.position.y -= minY;
};

// ── Fallback box if a model file fails to load ──────────────────────────────
// Better than crashing — shows a colored box with correct dimensions
const buildFallbackBox = (furnitureData) => {
  const width = furnitureData.width || 1.0;
  const height = furnitureData.height || 0.85;
  const depth = furnitureData.depth || 0.9;

  const geometry = new THREE.BoxGeometry(width, height, depth);
  const material = new THREE.MeshStandardMaterial({
    color: new THREE.Color(safeColor(furnitureData.primaryColor, "primary")),
    roughness: furnitureData.roughness ?? 0.75,
    metalness: furnitureData.metalness ?? 0.0,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  // Position so bottom sits on floor
  mesh.position.y = height / 2;

  const group = new THREE.Group();
  group.add(mesh);

  console.warn("Using fallback box — model file may be missing");
  return group;
};