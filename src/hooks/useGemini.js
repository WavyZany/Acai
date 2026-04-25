import { ROOM_ANALYSIS_PROMPT } from "../prompts/roomAnalysisPrompt";
import { getFurniturePrompt } from "../prompts/furniturePrompt";
import { getPlacementPrompt } from "../prompts/placementPrompt";
import { getVoiceCommandPrompt } from "../prompts/voiceCommandPrompt";
import {
  safeParseJSON,
  mergeWithFallback,
  ROOM_FALLBACK,
  FURNITURE_FALLBACK,
  PLACEMENT_FALLBACK,
} from "../utils/jsonUtils";
import { clampFurnitureDimensions, clampPlacementCoordinates, clampHarmonyScore } from "../utils/dimensionUtils";
import { safeColor } from "../utils/colorUtils";
import { MODEL_NAMES } from "../constants/modelRegistry";

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;

// Model selection: Use Gemini for vision tasks, Gemma 4 for reasoning
const VISION_MODEL = 'gemini-2.0-flash-exp'; // For image analysis
const REASONING_MODEL = 'gemma-4-31b-it'; // For reasoning and decision making

const getApiUrl = (modelName) => 
  `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${API_KEY}`;

// ── Core fetch function ───────────────────────────────────────────────────────
// All API calls go through this function with model selection
const callModel = async (parts, modelName = VISION_MODEL, retryCount = 0) => {
  const API_URL = getApiUrl(modelName);
  
  if (!API_KEY) {
    throw new Error("VITE_GEMINI_API_KEY is not set in your .env file");
  }

  const requestBody = {
    contents: [{ parts }],
    generationConfig: {
      temperature: modelName === REASONING_MODEL ? 0.0 : 0.1,
      maxOutputTokens: 2048,
      topP: 0.95,
      topK: 40,
    },
  };

  // For reasoning model, add system instruction for JSON output
  if (modelName === REASONING_MODEL) {
    requestBody.systemInstruction = {
      parts: [{ text: "You are a JSON generator. Always output valid JSON only, with no explanations or markdown." }]
    };
  }

  const response = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(requestBody),
  });

  // Handle rate limiting with one automatic retry after 10 seconds
  if (response.status === 429 && retryCount === 0) {
    console.warn(`${modelName} rate limit hit — waiting 10 seconds and retrying...`);
    await new Promise((resolve) => setTimeout(resolve, 10000));
    return callModel(parts, modelName, 1);
  }

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(
      `${modelName} API error ${response.status}: ${errorBody?.error?.message || response.statusText}`
    );
  }

  const data = await response.json();

  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error(`${modelName} returned an empty response`);
  }

  return text;
};

// ── Builds the image part for Gemini's multimodal input ──────────────────────
const imagePart = (base64, mimeType = "image/jpeg") => ({
  inlineData: { mimeType, data: base64 },
});

const textPart = (text) => ({ text });

// ── Call 1: Room Analysis (Vision) ────────────────────────────────────────────
export const analyzeRoom = async (base64) => {
  console.log('🔍 Gemini (Vision): analyzing room image...');

  try {
    // Use Gemini for vision analysis
    const rawText = await callModel([
      imagePart(base64),
      textPart(ROOM_ANALYSIS_PROMPT),
    ], VISION_MODEL);

    console.log('✅ Gemini room analysis response:', rawText);

    const parsed = safeParseJSON(rawText, ROOM_FALLBACK);
    const merged = mergeWithFallback(parsed, ROOM_FALLBACK);

    // Validate and sanitize critical fields
    merged.wallColor = safeColor(merged.wallColor, "wall");
    merged.palette = Array.isArray(merged.palette)
      ? merged.palette.map((c) => safeColor(c, "wall"))
      : ROOM_FALLBACK.palette;

    console.log('Gemini room analysis result:', merged);
    return merged;

  } catch (error) {
    console.error('analyzeRoom failed:', error.message);
    // Always return something usable — never throw to the UI
    return ROOM_FALLBACK;
  }
};

// ── Call 2: Furniture Analysis (Vision) ───────────────────────────────────────
export const analyzeFurniture = async (base64) => {
  console.log('🔍 Gemini (Vision): analyzing furniture image...');

  try {
    // Use Gemini for vision analysis
    const rawText = await callModel([
      imagePart(base64),
      textPart(getFurniturePrompt()),
    ], VISION_MODEL);

    console.log('✅ Gemini furniture analysis response:', rawText);

    const parsed = safeParseJSON(rawText, FURNITURE_FALLBACK);
    const merged = mergeWithFallback(parsed, FURNITURE_FALLBACK);

    // Ensure selectedModel is one we actually have
    // If Gemini hallucinates a model name, fall back to the first available model
    if (!MODEL_NAMES.includes(merged.selectedModel)) {
      console.warn(
        `Gemini returned unknown model "${merged.selectedModel}", using fallback`
      );
      merged.selectedModel = MODEL_NAMES[0];
    }

    // Sanitize colors
    merged.primaryColor = safeColor(merged.primaryColor, "primary");
    merged.secondaryColor = safeColor(merged.secondaryColor, "secondary");

    // Clamp dimensions to realistic ranges
    const clamped = clampFurnitureDimensions(
      { width: merged.width, height: merged.height, depth: merged.depth },
      merged.selectedModel
    );
    merged.width = clamped.width;
    merged.height = clamped.height;
    merged.depth = clamped.depth;

    // Clamp material properties
    merged.roughness = Math.min(1, Math.max(0, parseFloat(merged.roughness) || 0.75));
    merged.metalness = Math.min(1, Math.max(0, parseFloat(merged.metalness) || 0.0));

    console.log('Gemini furniture analysis result:', merged);
    return merged;

  } catch (error) {
    console.error('analyzeFurniture failed:', error.message);
    return FURNITURE_FALLBACK;
  }
};

// ── Call 3: Placement Logic (Reasoning with Gemma) ────────────────────────────
export const generatePlacement = async (roomData, furnitureData) => {
  console.log('🧠 Gemma 4 (Reasoning): generating optimal furniture placement...');

  try {
    // Use Gemma 4 31B IT for advanced reasoning and decision making
    const rawText = await callModel([
      textPart(getPlacementPrompt(roomData, furnitureData)),
    ], REASONING_MODEL);

    console.log('✅ Gemma 4 placement decision:', rawText);

    const parsed = safeParseJSON(rawText, PLACEMENT_FALLBACK);
    const merged = mergeWithFallback(parsed, PLACEMENT_FALLBACK);

    // Clamp placement coordinates to valid room positions
    const clamped = clampPlacementCoordinates(
      { x: merged.x, z: merged.z, rotationY: merged.rotationY },
      { width: furnitureData.width, depth: furnitureData.depth }
    );
    merged.x = clamped.x;
    merged.z = clamped.z;
    merged.rotationY = clamped.rotationY;

    // Clamp harmony score
    merged.harmony = clampHarmonyScore(merged.harmony);

    // Ensure arrays are actually arrays
    merged.tips = Array.isArray(merged.tips) ? merged.tips : PLACEMENT_FALLBACK.tips;
    merged.warnings = Array.isArray(merged.warnings) ? merged.warnings : [];

    console.log('Gemma 4 placement result:', merged);
    return merged;

  } catch (error) {
    console.error('generatePlacement failed:', error.message);
    return PLACEMENT_FALLBACK;
  }
};

// ── Call 4: Voice Command Parsing (Reasoning with Gemma) ──────────────────────
export const parseVoiceCommand = async (transcript, furnitureList) => {
  console.log('🧠 Gemma 4 (Reasoning): parsing voice command...');

  try {
    // Use Gemma 4 31B IT for natural language understanding and reasoning
    const rawText = await callModel([
      textPart(getVoiceCommandPrompt(transcript, furnitureList)),
    ], REASONING_MODEL);

    console.log('✅ Gemma 4 command interpretation:', rawText);

    const parsed = safeParseJSON(rawText, {
      action: "unknown",
      target: null,
      value: null,
      confidence: 0,
      message: "Could not understand the command",
    });

    // Map common action variations to standard actions and set appropriate values
    const actionMap = {
      'up': { action: 'height', value: 0.5 },
      'down': { action: 'height', value: -0.5 },
      'raise': { action: 'height', value: 0.5 },
      'lower': { action: 'height', value: -0.5 },
      'lift': { action: 'height', value: 0.5 },
      'bigger': { action: 'scale', value: 1.5 },
      'smaller': { action: 'scale', value: 0.5 },
      'resize': { action: 'scale' },
      'turn': { action: 'rotate' },
      'spin': { action: 'rotate' },
      'remove': { action: 'delete' },
      'left': { action: 'move', value: { x: -1, z: 0 } },
      'right': { action: 'move', value: { x: 1, z: 0 } },
      'forward': { action: 'move', value: { x: 0, z: -1 } },
      'back': { action: 'move', value: { x: 0, z: 1 } },
      'backward': { action: 'move', value: { x: 0, z: 1 } }
    };
    
    // Apply action mapping if needed
    if (actionMap[parsed.action]) {
      const mapping = actionMap[parsed.action];
      parsed.action = mapping.action;
      // Only set value if it wasn't already provided by Gemini
      if (mapping.value !== undefined && (parsed.value === null || parsed.value === undefined)) {
        parsed.value = mapping.value;
        parsed.relative = true; // Direction-based commands are always relative
      }
    }
    
    // Validate action is one of the allowed types
    const validActions = ["scale", "rotate", "move", "height", "delete", "select", "unknown"];
    if (!validActions.includes(parsed.action)) {
      parsed.action = "unknown";
    }

    // Convert confidence from 0-100 to 0-1 range
    let confidence = parseFloat(parsed.confidence) || 0;
    if (confidence > 1) {
      confidence = confidence / 100; // Convert from 0-100 to 0-1
    }
    parsed.confidence = Math.min(1, Math.max(0, confidence));

    console.log('Gemma 4 voice command result:', parsed);
    return parsed;

  } catch (error) {
    console.error('parseVoiceCommand failed:', error.message);
    return {
      action: "unknown",
      target: null,
      value: null,
      confidence: 0,
      message: "Failed to process voice command",
    };
  }
};

// Made with Bob
