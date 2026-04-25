export const ROOM_ANALYSIS_PROMPT = `You are an interior design AI providing structured data to a 3D rendering system.
Analyze the room photo carefully and return ONLY a valid JSON object.
Do not include any text before or after the JSON.
Do not use markdown code fences.
Do not include comments inside the JSON.

Return exactly this structure with exactly these field names:
{
  "style": "one of exactly: Scandinavian, Industrial, Mid-Century Modern, Contemporary, Traditional, Rustic, Minimalist, Art Deco, Coastal, Eclectic",
  "palette": ["#hexcode", "#hexcode", "#hexcode"],
  "lighting": "one of exactly: Natural, Artificial, Mixed",
  "estimatedSize": "one of exactly: Small, Medium, Large, Very Large",
  "mood": "one of exactly: Calm, Energetic, Cozy, Formal, Playful, Dramatic",
  "features": ["feature1", "feature2", "feature3"],
  "wallColor": "#hexcode",
  "floorType": "one of exactly: Hardwood, Tile, Carpet, Concrete, Marble, Laminate, Vinyl",
  "ceilingHeight": "one of exactly: Low, Standard, High, Very High",
  "naturalLightDirection": "one of exactly: North, South, East, West, Multiple, None",
  "roomShape": "one of exactly: Rectangular, Square, L-Shaped, U-Shaped, Circular, Irregular, Open-Plan",
  "dimensions": {
    "width": 5.0,
    "depth": 4.0,
    "height": 2.7
  },
  "walls": [
    {"start": [0, 0], "end": [5, 0], "hasWindow": false, "hasDoor": false},
    {"start": [5, 0], "end": [5, 4], "hasWindow": true, "hasDoor": false},
    {"start": [5, 4], "end": [0, 4], "hasWindow": false, "hasDoor": false},
    {"start": [0, 4], "end": [0, 0], "hasWindow": false, "hasDoor": true}
  ]
}

Rules:
- All hex codes must be valid 6-digit hex colors starting with #
- palette must contain exactly 3 hex codes representing the dominant colors in the room
- features must contain exactly 3 short descriptive strings
- dimensions should be in meters (width, depth, height)
- walls array defines the room perimeter with coordinates in meters
- For rectangular rooms, provide 4 walls; for L-shaped, provide 6-8 walls; adjust based on shape
- Mark walls with windows or doors appropriately
- Every field is required, do not omit any`;