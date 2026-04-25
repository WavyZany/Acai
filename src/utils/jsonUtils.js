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

// Step 1: Strip markdown code fences and backticks
const stripFences = (text) => {
  return text
    .replace(/```json\n?/g, "")
    .replace(/```\n?/g, "")
    .replace(/`/g, "") // Remove all backticks
    .trim();
};

// Step 2: Extract only the JSON object from the response
// Gemini sometimes adds explanatory text before or after the JSON
const extractJSON = (text) => {
  // Remove any remaining backticks first
  text = text.replace(/`/g, "");
  
  // Strategy 1: Look for a JSON object that contains "action" field (our main object)
  // This helps avoid picking up nested objects like {"x":1,"z":0}
  const actionMatch = text.match(/\{[^{}]*"action"\s*:\s*"[^"]*"[^{}]*(?:\{[^{}]*\}[^{}]*)?\}/);
  if (actionMatch) {
    return actionMatch[0];
  }
  
  // Strategy 2: Look for a line that starts with { and ends with } and contains "action"
  const lines = text.split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('{') && trimmed.endsWith('}') && trimmed.includes('"action"')) {
      return trimmed;
    }
  }
  
  // Strategy 3: Find the last occurrence of a JSON-like structure with "action"
  // Look for the last { followed by the last } that contains "action"
  const lastBraceIndex = text.lastIndexOf("}");
  if (lastBraceIndex !== -1) {
    // Work backwards to find the matching opening brace
    let braceCount = 1;
    for (let i = lastBraceIndex - 1; i >= 0; i--) {
      if (text[i] === '}') braceCount++;
      if (text[i] === '{') braceCount--;
      if (braceCount === 0) {
        const candidate = text.substring(i, lastBraceIndex + 1);
        // Only return if it contains "action" field
        if (candidate.includes('"action"') || candidate.includes("'action'")) {
          return candidate;
        }
        break;
      }
    }
  }
  
  // Strategy 4: Try to find any complete JSON object
  const jsonMatch = text.match(/\{(?:[^{}]|\{[^{}]*\})*\}/);
  if (jsonMatch && (jsonMatch[0].includes('"action"') || jsonMatch[0].includes("'action'"))) {
    return jsonMatch[0];
  }
  
  // Strategy 5: Fallback - Find the first { and last }
  const firstBrace = text.indexOf("{");
  const lastBrace = text.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace === -1) return null;
  
  return text.substring(firstBrace, lastBrace + 1);
};

// Step 2.5: Parse field descriptions into JSON (when model explains instead of outputting JSON)
const parseFieldDescriptions = (text) => {
  console.log("Attempting to parse field descriptions...");
  
  const result = {};
  
  // Extract action
  const actionMatch = text.match(/[`"]?action[`"]?\s*:\s*[`"](\w+)[`"]/i);
  if (actionMatch) result.action = actionMatch[1];
  
  // Extract target
  const targetMatch = text.match(/[`"]?target[`"]?\s*:\s*[`"](\w+)[`"]/i);
  if (targetMatch) result.target = targetMatch[1];
  
  // Extract value (can be number, null, or object)
  // First try to find a JSON object for value
  const valueObjMatch = text.match(/[`"]?value[`"]?\s*:\s*(\{[^}]+\})/i);
  if (valueObjMatch) {
    try {
      // Remove backticks and parse
      const cleanedObj = valueObjMatch[1].replace(/`/g, '');
      result.value = JSON.parse(cleanedObj);
    } catch (e) {
      console.warn("Failed to parse value object:", e);
      // Try alternative parsing
      const xMatch = valueObjMatch[1].match(/[`"]?x[`"]?\s*:\s*(-?\d+\.?\d*)/);
      const zMatch = valueObjMatch[1].match(/[`"]?z[`"]?\s*:\s*(-?\d+\.?\d*)/);
      if (xMatch && zMatch) {
        result.value = { x: parseFloat(xMatch[1]), z: parseFloat(zMatch[1]) };
      }
    }
  } else {
    // Try to match simple value (number or null)
    const valueMatch = text.match(/[`"]?value[`"]?\s*:\s*([^,\n]+)/i);
    if (valueMatch) {
      const valueStr = valueMatch[1].trim();
      if (valueStr === 'null') {
        result.value = null;
      } else {
        // Try to parse as number
        const num = parseFloat(valueStr);
        result.value = isNaN(num) ? null : num;
      }
    }
  }
  
  // Extract relative
  const relativeMatch = text.match(/[`"]?relative[`"]?\s*:\s*(true|false)/i);
  if (relativeMatch) result.relative = relativeMatch[1].toLowerCase() === 'true';
  
  // Extract confidence
  const confidenceMatch = text.match(/[`"]?confidence[`"]?\s*:\s*(\d+)/i);
  if (confidenceMatch) result.confidence = parseInt(confidenceMatch[1]);
  
  // Extract message
  const messageMatch = text.match(/[`"]?message[`"]?\s*:\s*[`"]([^`"\n]+)[`"]/i);
  if (messageMatch) result.message = messageMatch[1];
  
  // Check if we got enough fields to construct valid JSON
  if (result.action && result.target !== undefined) {
    console.log("Successfully parsed field descriptions:", result);
    return JSON.stringify(result);
  }
  
  console.warn("Could not parse enough fields from descriptions");
  return null;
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
  let extracted = extractJSON(cleaned);
  
  // Step 2.5: If no JSON found, try parsing field descriptions
  if (!extracted) {
    console.warn("safeParseJSON: could not find JSON object, trying field description parser");
    extracted = parseFieldDescriptions(cleaned);
    if (!extracted) {
      console.warn("safeParseJSON: field description parser also failed");
      console.log("Raw response was:", rawText);
      return fallback;
    }
  }

  console.log("safeParseJSON: extracted JSON string:", extracted);

  // Step 3: Try parsing as-is
  try {
    const parsed = JSON.parse(extracted);
    console.log("safeParseJSON: successfully parsed JSON:", parsed);
    return parsed;
  } catch (e) {
    console.warn("safeParseJSON: initial parse failed, attempting fixes", e.message);
  }

  // Step 4: Try after fixing common issues
  try {
    const fixed = fixCommonIssues(extracted);
    console.log("safeParseJSON: trying fixed JSON:", fixed);
    const parsed = JSON.parse(fixed);
    console.log("safeParseJSON: successfully parsed fixed JSON:", parsed);
    return parsed;
  } catch (e) {
    console.warn("safeParseJSON: all parse attempts failed, using fallback", e.message);
    console.log("Raw response was:", rawText);
    console.log("Extracted was:", extracted);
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