const MAX_WIDTH = 1280;
const MAX_HEIGHT = 960;
const JPEG_QUALITY = 0.85;
const MAX_FILE_SIZE_MB = 10;

// Validates that the file is an image and under the size limit
export const validateImageFile = (file) => {
  if (!file) return { valid: false, error: "No file provided" };

  if (!file.type.startsWith("image/")) {
    return { valid: false, error: "Please upload an image file" };
  }

  const sizeMB = file.size / (1024 * 1024);
  if (sizeMB > MAX_FILE_SIZE_MB) {
    return {
      valid: false,
      error: `Image must be under ${MAX_FILE_SIZE_MB}MB`,
    };
  }

  return { valid: true, error: null };
};

// Creates a preview URL for displaying the image in the UI
export const createPreviewUrl = (file) => {
  return URL.createObjectURL(file);
};

// Resizes image using canvas to reduce payload size for Gemini
// Gemini doesn't need full resolution - 1280x960 is more than enough
const resizeImage = (file) => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(url);

      let { width, height } = img;

      // Only resize if the image exceeds our max dimensions
      if (width > MAX_WIDTH || height > MAX_HEIGHT) {
        const aspectRatio = width / height;
        if (width > height) {
          width = MAX_WIDTH;
          height = Math.round(MAX_WIDTH / aspectRatio);
        } else {
          height = MAX_HEIGHT;
          width = Math.round(MAX_HEIGHT * aspectRatio);
        }
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, width, height);

      resolve(canvas.toDataURL("image/jpeg", JPEG_QUALITY));
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Failed to load image for resizing"));
    };

    img.src = url;
  });
};

// Main function: takes a File, returns base64 string ready for Gemini
// Resizes first to keep payload small and API calls fast
export const fileToBase64 = async (file) => {
  try {
    const dataUrl = await resizeImage(file);
    // Remove the data:image/jpeg;base64, prefix - Gemini only wants the raw base64
    return dataUrl.split(",")[1];
  } catch (error) {
    console.warn("Resize failed, falling back to direct encoding:", error);

    // Fallback: encode without resizing
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(",")[1]);
      reader.onerror = () => reject(new Error("FileReader failed"));
      reader.readAsDataURL(file);
    });
  }
};