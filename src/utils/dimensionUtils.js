// Safe ranges for placement coordinates in the Three.js scene
// Room is 8m wide (X: -4 to 4) and 7m deep (Z: -3.5 to 3.5)
// We keep furniture 0.3m away from walls minimum
const ROOM = {
  halfWidth: 4,
  halfDepth: 3.5,
  wallBuffer: 0.3,
};

// Safe ranges for furniture dimensions in meters
// Used to clamp Gemini's estimates to realistic values
const DIMENSION_LIMITS = {
  Chair: { width: [0.4, 0.8], height: [0.7, 1.2], depth: [0.4, 0.8] },
  Table: { width: [0.6, 3.0], height: [0.6, 0.9], depth: [0.5, 1.5] },
  Bed: { width: [0.9, 2.2], height: [0.5, 1.0], depth: [1.9, 2.3] },
  Couch: { width: [1.5, 3.5], height: [0.7, 1.1], depth: [0.7, 1.2] },
  Mirror: { width: [0.4, 1.2], height: [0.8, 2.0], depth: [0.02, 0.1] },
  Picture: { width: [0.3, 1.5], height: [0.3, 1.5], depth: [0.02, 0.1] },
  Plant: { width: [0.2, 0.6], height: [0.3, 2.0], depth: [0.2, 0.6] },
  Shelf: { width: [0.6, 2.5], height: [1.0, 2.4], depth: [0.25, 0.5] },
  default: { width: [0.3, 3.5], height: [0.3, 2.5], depth: [0.3, 2.5] },
};

// Clamps a number between min and max
const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

// Ensures a value is a valid number, returns fallback if not
const safeNumber = (value, fallback) => {
  const num = parseFloat(value);
  return isNaN(num) ? fallback : num;
};

// Clamps furniture dimensions to realistic real-world ranges
// modelType should match a key in DIMENSION_LIMITS
export const clampFurnitureDimensions = (dimensions, modelType = "default") => {
  const limits = DIMENSION_LIMITS[modelType] || DIMENSION_LIMITS.default;

  return {
    width: clamp(
      safeNumber(dimensions.width, 1.0),
      limits.width[0],
      limits.width[1]
    ),
    height: clamp(
      safeNumber(dimensions.height, 0.8),
      limits.height[0],
      limits.height[1]
    ),
    depth: clamp(
      safeNumber(dimensions.depth, 0.8),
      limits.depth[0],
      limits.depth[1]
    ),
  };
};

// Clamps placement coordinates so furniture stays inside the room
// Takes furniture dimensions into account so it doesn't clip walls
export const clampPlacementCoordinates = (placement, furnitureDimensions) => {
  const { width = 1.0, depth = 1.0 } = furnitureDimensions || {};

  const maxX = ROOM.halfWidth - width / 2 - ROOM.wallBuffer;
  const maxZ = ROOM.halfDepth - depth / 2 - ROOM.wallBuffer;

  const x = clamp(safeNumber(placement.x, 0), -maxX, maxX);
  const z = clamp(safeNumber(placement.z, -1.0), -maxZ, maxZ);

  // rotationY should be one of 4 cardinal directions in radians
  const validRotations = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
  const rawRotation = safeNumber(placement.rotationY, 0);
  const rotationY = validRotations.reduce((prev, curr) =>
    Math.abs(curr - rawRotation) < Math.abs(prev - rawRotation) ? curr : prev
  );

  return { x, z, rotationY };
};

// Clamps harmony score to 0-100 integer range
export const clampHarmonyScore = (score) => {
  return Math.round(clamp(safeNumber(score, 75), 0, 100));
};