export const MODEL_REGISTRY = {
    /* File Structure:
    Every model is a key-value pair. Key is what Gemini will return as selectedModel
    Once Gemini returns selectedModel, the loader calls getModel("Chair") (for example)
    Keys must match the "name" field exactly for MODEL_NAMES to work correctly
    */
  Chair: {
    name: "Chair",
    path: "/models/Chair.glb",
    label: "Chair",
    category: "seating",
    defaultDimensions: { width: 0.55, height: 0.9, depth: 0.55 },
  },
  Table: {
    name: "Table",
    path: "/models/Table.glb",
    label: "Table",
    category: "tables",
    defaultDimensions: { width: 1.2, height: 0.75, depth: 0.7 },
  },
  Bed: {
    name: "Bed",
    path: "/models/Bed.glb",
    label: "Bed",
    category: "bedroom",
    defaultDimensions: { width: 2.0, height: 0.6, depth: 2.1 },
  },
  Couch: {
    name: "Couch",
    path: "/models/Couch.glb",
    label: "Couch",
    category: "seating",
    defaultDimensions: { width: 2.0, height: 0.85, depth: 0.9 },
  },
  Mirror: {
    name: "Mirror",
    path: "/models/Mirror.glb",
    label: "Mirror",
    category: "decor",
    defaultDimensions: { width: 0.8, height: 1.5, depth: 0.05 },
  },
  Picture: {
    name: "Picture",
    path: "/models/Picture.glb",
    label: "Picture",
    category: "decor",
    defaultDimensions: { width: 0.6, height: 0.8, depth: 0.05 },
  },
  Plant: {
    name: "Plant",
    path: "/models/Plant.glb",
    label: "Plant",
    category: "decor",
    defaultDimensions: { width: 0.3, height: 0.6, depth: 0.3 },
  },
  Shelf: {
    name: "Shelf",
    path: "/models/Shelf.glb",
    label: "Shelf",
    category: "storage",
    defaultDimensions: { width: 1.0, height: 1.8, depth: 0.35 },
  },
};

export const MODEL_NAMES = Object.keys(MODEL_REGISTRY);

export const getModel = (name) => {
  return MODEL_REGISTRY[name] ?? MODEL_REGISTRY["Chair"];
};