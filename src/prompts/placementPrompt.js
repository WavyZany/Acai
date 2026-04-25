export const getPlacementPrompt = (roomData, furnitureData) => {
  return `You are an expert interior designer providing spatial placement data to a 3D renderer.

The 3D scene represents a room with these dimensions:
- Width: 8 meters (X axis: -4 is left wall, 4 is right wall)
- Depth: 7 meters (Z axis: -3.5 is back wall, 3.5 is front toward viewer)
- Height: 4 meters

The furniture must not be placed within 0.3 meters of any wall.
The furniture piece has these estimated dimensions:
- Width: ${furnitureData.width}m
- Depth: ${furnitureData.depth}m

Here is the room analysis:
${JSON.stringify(roomData, null, 2)}

Here is the furniture piece being placed:
${JSON.stringify(furnitureData, null, 2)}

Analyze the room style, size, and existing features. Then determine the optimal placement
for this furniture piece considering: natural light direction, room style compatibility,
traffic flow, and design balance.

Return ONLY a valid JSON object, no text before or after, no markdown fences:
{
  "x": suggested X position as a number (center of furniture, between -3.5 and 3.5),
  "z": suggested Z position as a number (center of furniture, between -3.0 and 3.0),
  "rotationY": rotation in radians as a number, one of exactly: 0, 1.5708, 3.1416, -1.5708,
  "narrative": "2-3 sentences explaining the design rationale for this exact placement",
  "tips": ["specific tip 1", "specific tip 2", "specific tip 3"],
  "harmony": integer from 0 to 100 representing style compatibility between room and furniture,
  "harmonyReason": "one sentence explaining why this harmony score was given",
  "warnings": ["any style conflict or spatial concern — empty array if none"]
}

Rules:
- x and z must be plain numbers, no strings
- rotationY must be exactly one of: 0, 1.5708, 3.1416, -1.5708
- harmony must be a plain integer, no decimals
- tips must contain exactly 3 strings
- warnings can be an empty array if there are no concerns
- narrative must reference specific details from the room analysis, not generic advice
- Every field is required, do not omit any`;
};