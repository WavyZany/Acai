import { MODEL_REGISTRY } from "../constants/modelRegistry";

// Builds the model list dynamically from the registry
// So when you add more models later this prompt updates automatically
const buildModelList = () => {
  return Object.values(MODEL_REGISTRY)
    .map((model) => `- ${model.name}: a ${model.label.toLowerCase()}`)
    .join("\n");
};

export const getFurniturePrompt = (visionDetection = null) => {
  const modelList = buildModelList();

  // Add Cloud Vision context if available
  let visionContext = '';
  if (visionDetection && visionDetection.detected) {
    visionContext = `\n\nIMPORTANT: Google Cloud Vision API has pre-analyzed this image and detected:
- Furniture Type: ${visionDetection.furnitureType}
- Confidence: ${(visionDetection.confidence * 100).toFixed(1)}%
- Detected Labels: ${visionDetection.labels.join(', ')}

Use this information to guide your model selection. The Cloud Vision detection is highly reliable.`;
  }

  return `You are an interior design AI helping match a furniture photo to a 3D model library.
Analyze the furniture photo carefully and return ONLY a valid JSON object.
Do not include any text before or after the JSON.
Do not use markdown code fences.
Do not include comments inside the JSON.
${visionContext}

You have access to these furniture models:
${modelList}

Choose the single model from the list above that best matches what you see in the photo.
You must use the exact model name as it appears in the list.

Return exactly this structure with exactly these field names:
{
  "selectedModel": "exact model name from the list above",
  "confidence": "one of exactly: high, medium, low",
  "primaryColor": "#hexcode of the dominant color of the piece",
  "secondaryColor": "#hexcode of the legs, frame, or accent color",
  "roughness": 0.0 to 1.0 where 0 is mirror-smooth and 1 is fully matte,
  "metalness": 0.0 to 1.0 where 0 is non-metal and 1 is pure metal,
  "width": estimated real world width in meters as a number,
  "height": estimated real world height in meters as a number,
  "depth": estimated real world depth in meters as a number,
  "style": "one of exactly: Modern, Traditional, Scandinavian, Industrial, Rustic, Art Deco, Mid-Century",
  "material": "one of exactly: Fabric, Leather, Solid Wood, Engineered Wood, Metal, Glass, Marble, Rattan, Velvet, Plastic",
  "description": "one sentence describing the piece"
}

Rules:
- selectedModel must be one of the exact names from the model list, nothing else
- All hex codes must be valid 6-digit hex colors starting with #
- If the piece has no distinct secondary color use the same value as primaryColor but slightly darker
- width, height, depth must be plain numbers in meters, no units, no strings
- roughness and metalness must be plain numbers between 0.0 and 1.0
- Every field is required, do not omit any`;
};