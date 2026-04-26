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
import { detectFurniture, mapFurnitureToModel } from "../utils/cloudVisionUtils";

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${API_KEY}`;
// ── Core fetch function ───────────────────────────────────────────────────────
// All three API calls go through this single function
const callGemini = async (parts, retryCount = 0) => {
  if (!API_KEY) {
    throw new Error("VITE_GEMINI_API_KEY is not set in your .env file");
  }

  const response = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts }],
      generationConfig: {
        temperature: 0.1,
        maxOutputTokens: 2048,
      },
    }),
  });

  // Handle rate limiting with one automatic retry after 10 seconds
  if (response.status === 429 && retryCount === 0) {
    console.warn("Gemini rate limit hit — waiting 10 seconds and retrying...");
    await new Promise((resolve) => setTimeout(resolve, 10000));
    return callGemini(parts, 1);
  }

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(
      `Gemini API error ${response.status}: ${errorBody?.error?.message || response.statusText}`
    );
  }

  const data = await response.json();

  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error("Gemini returned an empty response");
  }

  return text;
};

// ── Builds the image part for Gemini's multimodal input ──────────────────────
const imagePart = (base64, mimeType = "image/jpeg") => ({
  inlineData: { mimeType, data: base64 },
});

const textPart = (text) => ({ text });

// ── Call 1: Room Analysis ─────────────────────────────────────────────────────
export const analyzeRoom = async (base64) => {
  console.log("Gemini: analyzing room...");

  try {
    const rawText = await callGemini([
      imagePart(base64),
      textPart(ROOM_ANALYSIS_PROMPT),
    ]);

    console.log("Gemini raw room response:", rawText);

    const parsed = safeParseJSON(rawText, ROOM_FALLBACK);
    const merged = mergeWithFallback(parsed, ROOM_FALLBACK);

    // Validate and sanitize critical fields
    merged.wallColor = safeColor(merged.wallColor, "wall");
    merged.palette = Array.isArray(merged.palette)
      ? merged.palette.map((c) => safeColor(c, "wall"))
      : ROOM_FALLBACK.palette;

    console.log("Gemini room analysis result:", merged);
    return merged;

  } catch (error) {
    console.error("analyzeRoom failed:", error.message);
    // Always return something usable — never throw to the UI
    return ROOM_FALLBACK;
  }
};

// ── Call 2: Furniture Analysis ────────────────────────────────────────────────
export const analyzeFurniture = async (base64) => {
  console.log("Gemini: analyzing furniture...");

  try {
    // Step 1: Use Cloud Vision API to detect furniture type first
    const visionDetection = await detectFurniture(base64);
    console.log("Cloud Vision detection result:", visionDetection);

    // Step 2: Pass Vision detection to Gemini for enhanced analysis
    const rawText = await callGemini([
      imagePart(base64),
      textPart(getFurniturePrompt(visionDetection)),
    ]);

    console.log("Gemini raw furniture response:", rawText);

    const parsed = safeParseJSON(rawText, FURNITURE_FALLBACK);
    const merged = mergeWithFallback(parsed, FURNITURE_FALLBACK);

    // Ensure selectedModel is one we actually have
    // If Gemini hallucinates a model name, use Cloud Vision detection as fallback
    if (!MODEL_NAMES.includes(merged.selectedModel)) {
      console.warn(
        `Gemini returned unknown model "${merged.selectedModel}", using Cloud Vision fallback`
      );
      
      // Use Cloud Vision detection to suggest the right model
      if (visionDetection.detected) {
        const suggestedModel = mapFurnitureToModel(visionDetection.furnitureType);
        merged.selectedModel = suggestedModel;
        console.log(`Cloud Vision suggests: ${suggestedModel}`);
      } else {
        merged.selectedModel = MODEL_NAMES[0];
      }
    }

    // Add Cloud Vision metadata to the result
    merged.visionDetection = visionDetection;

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

    console.log("Gemini furniture analysis result:", merged);
    return merged;

  } catch (error) {
    console.error("analyzeFurniture failed:", error.message);
    return FURNITURE_FALLBACK;
  }
};

// ── Call 3: Placement Logic ───────────────────────────────────────────────────
export const generatePlacement = async (roomData, furnitureData) => {
  console.log("Gemini: generating placement...");

  try {
    const rawText = await callGemini([
      textPart(getPlacementPrompt(roomData, furnitureData)),
    ]);

    console.log("Gemini raw placement response:", rawText);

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

    console.log("Gemini placement result:", merged);
    return merged;

  } catch (error) {
    console.error("generatePlacement failed:", error.message);
    return PLACEMENT_FALLBACK;
  }
};

// ── Call 4: Voice Command Parsing ─────────────────────────────────────────────
export const parseVoiceCommand = async (transcript, furnitureList) => {
  console.log("Gemini: parsing voice command...", transcript);

  try {
    const rawText = await callGemini([
      textPart(getVoiceCommandPrompt(transcript, furnitureList)),
    ]);

    console.log("Gemini raw voice command response:", rawText);

    const parsed = safeParseJSON(rawText, {
      action: "unknown",
      target: null,
      value: null,
      confidence: 0,
      message: "Could not understand the command",
    });

    // Validate action is one of the allowed types
    const validActions = ["scale", "rotate", "move", "height", "delete", "select", "unknown"];
    if (!validActions.includes(parsed.action)) {
      parsed.action = "unknown";
    }

    // Ensure confidence is between 0 and 1
    parsed.confidence = Math.min(1, Math.max(0, parseFloat(parsed.confidence) || 0));

    console.log("Gemini voice command result:", parsed);
    return parsed;

  } catch (error) {
    console.error("parseVoiceCommand failed:", error.message);
    return {
      action: "unknown",
      target: null,
      value: null,
      confidence: 0,
      message: "Failed to process voice command",
    };
  }
};