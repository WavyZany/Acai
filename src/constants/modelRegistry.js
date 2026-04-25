export const MODEL_REGISTRY = {
    /* File Structure: 
    Every model is a key-value pair. Key is what Gemini will return as selectedModel
    Once Gemini returns selectedModel, the loader calls getModel("chair") (for example)
    */
  chair: {
    name: "chair",
    path: "/models/chair.glb",
    label: "Chair",
    category: "seating",
    defaultDimensions: { width: 0.55, height: 0.9, depth: 0.55 }, // fallback
  },
  table: {
    name: "table",
    path: "/models/table.glb",
    label: "Table",
    category: "tables",
    defaultDimensions: { width: 1.2, height: 0.75, depth: 0.7 },
  },
};

export const MODEL_NAMES = Object.keys(MODEL_REGISTRY);

export const getModel = (name) => {
  return MODEL_REGISTRY[name] ?? MODEL_REGISTRY["chair"];
};