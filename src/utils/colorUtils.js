// Default colors used when Gemini returns invalid hex values
const DEFAULTS = {
  primary: "#8B7052",
  secondary: "#5A4032",
  wall: "#EDE6D8",
  floor: "#BFA882",
};

// Floor type to color mapping for the Three.js room scene
export const FLOOR_COLORS = {
  Hardwood: "#BFA882",
  Tile: "#C8C8C4",
  Carpet: "#8B7B6B",
  Concrete: "#AAAAAA",
  Marble: "#E8E6E0",
  Laminate: "#C4A882",
  Vinyl: "#A8A49C",
};

// Validates a hex color string
// Accepts: #RGB, #RRGGBB (with or without #)
export const isValidHex = (hex) => {
  if (!hex || typeof hex !== "string") return false;
  return /^#?([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(hex.trim());
};

// Ensures hex has a # prefix and is 6 digits
export const normalizeHex = (hex) => {
  if (!hex) return null;
  let cleaned = hex.trim();
  if (!cleaned.startsWith("#")) cleaned = "#" + cleaned;
  // Expand shorthand #RGB to #RRGGBB
  if (cleaned.length === 4) {
    cleaned =
      "#" +
      cleaned[1] +
      cleaned[1] +
      cleaned[2] +
      cleaned[2] +
      cleaned[3] +
      cleaned[3];
  }
  return cleaned;
};

// Safe color getter - returns normalized hex or a fallback
export const safeColor = (hex, fallbackKey = "primary") => {
  const normalized = normalizeHex(hex);
  if (normalized && isValidHex(normalized)) return normalized;
  console.warn(`Invalid hex color: "${hex}", using fallback`);
  return DEFAULTS[fallbackKey] || DEFAULTS.primary;
};

// Returns the Three.js floor color for a given floor type string
export const getFloorColor = (floorType) => {
  return FLOOR_COLORS[floorType] || FLOOR_COLORS["Hardwood"];
};

// Darkens a hex color by a given percentage (0-100)
// Used for secondary elements like legs and frames
export const darkenColor = (hex, percent) => {
  const normalized = normalizeHex(hex);
  if (!normalized || !isValidHex(normalized)) return DEFAULTS.secondary;

  const num = parseInt(normalized.replace("#", ""), 16);
  const r = Math.max(0, (num >> 16) - Math.round(2.55 * percent));
  const g = Math.max(0, ((num >> 8) & 0xff) - Math.round(2.55 * percent));
  const b = Math.max(0, (num & 0xff) - Math.round(2.55 * percent));

  return (
    "#" +
    ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).toUpperCase()
  );
};