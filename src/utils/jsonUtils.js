// Fallback objects used when Gemini returns unparseable JSON

export const ROOM_FALLBACK = {
  style: "Contemporary",
  palette: ["#EDE6D8", "#BFA882", "#5A5048"],
  lighting: "Natural",
  estimatedSize: "Medium (15-30m²)",
  mood: "Calm",
  features: ["Open plan", "Natural light", "Neutral tones"],
  wallColor: "#EDE6D8",
  floorType: "Hardwood",
  ceilingHeight: "Standard (2.2-2.7m)",
  naturalLightDirection: "South",
};

export const FURNITURE_FALLBACK = {
  selectedModel: "chair",
  confidence: "low",
  primaryColor: "#8B7052",
  secondaryColor: "#5A4032",
  roughness: 0.75,
  metalness: 0.0,
  width: 0.55,
  height: 0.9,
  depth: 0.55,
  style: "Modern",
  material: "Fabric",
  description: "A modern upholstered chair",
};

export const PLACEMENT_FALLBACK = {
  x: 0,
  z: -1.0,
  rotationY: 0,
  narrative:
    "Centered placement creates a balanced focal point in the room, with equal sightlines from the entrance.",
  tips: [
    "Maintain 90cm clearance on all sides for comfortable circulation",
    "Face the piece toward the primary light source",
    "Balance with a complementary accent piece on the opposite wall",
  ],
  harmony: 75,
  harmonyReason: "Neutral contemporary furniture works well in most spaces.",
  warnings: [],
};

// Step 1: Strip markdown code fences Gemini sometimes adds
const stripFences = (text) => {
  return text.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
};

// Step 2: Extract only the JSON object from the response
// Gemini sometimes adds explanatory text before or after the JSON
const extractJSON = (text) => {
  const firstBrace = text.indexOf("{");
  const lastBrace = text.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace === -1) return null;
  return text.substring(firstBrace, lastBrace + 1);
};

// Step 3: Attempt to fix common JSON issues
const fixCommonIssues = (text) => {
  return (
    text
      // Replace single quotes with double quotes (Gemini sometimes uses these)
      .replace(/'/g, '"')
      // Remove trailing commas before closing braces/brackets
      .replace(/,\s*}/g, "}")
      .replace(/,\s*]/g, "]")
  );
};

// Main parsing function - runs through all steps with fallback
export const safeParseJSON = (rawText, fallback) => {
  if (!rawText || typeof rawText !== "string") {
    console.warn("safeParseJSON: received empty or non-string input");
    return fallback;
  }

  // Step 1: Strip fences
  let cleaned = stripFences(rawText);

  // Step 2: Extract JSON object
  const extracted = extractJSON(cleaned);
  if (!extracted) {
    console.warn("safeParseJSON: could not find JSON object in response");
    console.log("Raw response was:", rawText);
    return fallback;
  }

  // Step 3: Try parsing as-is
  try {
    return JSON.parse(extracted);
  } catch (e) {
    console.warn("safeParseJSON: initial parse failed, attempting fixes");
  }

  // Step 4: Try after fixing common issues
  try {
    const fixed = fixCommonIssues(extracted);
    return JSON.parse(fixed);
  } catch (e) {
    console.warn("safeParseJSON: all parse attempts failed, using fallback");
    console.log("Raw response was:", rawText);
    return fallback;
  }
};

// Merges parsed data with fallback to fill in any missing fields
export const mergeWithFallback = (parsed, fallback) => {
  const result = { ...fallback };
  for (const key in parsed) {
    if (parsed[key] !== null && parsed[key] !== undefined) {
      result[key] = parsed[key];
    }
  }
  return result;
};