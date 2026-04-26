// Google Cloud Vision API utility for furniture detection
const CLOUD_VISION_API_KEY = import.meta.env.VITE_CLOUD_VISION_API_KEY;
const VISION_API_URL = `https://vision.googleapis.com/v1/images:annotate?key=${CLOUD_VISION_API_KEY}`;

/**
 * Detect furniture type using Google Cloud Vision API
 * @param {string} base64Image - Base64 encoded image data
 * @returns {Promise<object>} Detection results with furniture type and confidence
 */
export const detectFurniture = async (base64Image) => {
  if (!CLOUD_VISION_API_KEY) {
    console.warn('Cloud Vision API key not found, skipping furniture detection');
    return {
      detected: false,
      furnitureType: null,
      confidence: 0,
      labels: [],
      message: 'Cloud Vision API not configured'
    };
  }

  try {
    console.log('Cloud Vision API: Initiating furniture detection...');

    const response = await fetch(VISION_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        requests: [
          {
            image: {
              content: base64Image
            },
            features: [
              {
                type: 'LABEL_DETECTION',
                maxResults: 10
              },
              {
                type: 'OBJECT_LOCALIZATION',
                maxResults: 5
              }
            ]
          }
        ]
      })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(`Cloud Vision API error ${response.status}: ${errorData?.error?.message || response.statusText}`);
    }

    const data = await response.json();
    console.log('Cloud Vision API: Raw response received:', data);

    // Extract labels and objects
    const labels = data.responses?.[0]?.labelAnnotations || [];
    const objects = data.responses?.[0]?.localizedObjectAnnotations || [];

    // Combine labels and objects for furniture detection
    const allDetections = [
      ...labels.map(l => ({ name: l.description.toLowerCase(), score: l.score })),
      ...objects.map(o => ({ name: o.name.toLowerCase(), score: o.score }))
    ];

    console.log('Cloud Vision API: All detections:', allDetections);

    // Furniture type mapping - matches MODEL_REGISTRY keys
    const furnitureTypes = {
      chair: ['chair', 'seat', 'armchair', 'office chair', 'dining chair', 'stool', 'bench'],
      table: ['table', 'desk', 'coffee table', 'dining table', 'side table', 'end table'],
      bed: ['bed', 'mattress', 'bedframe', 'bunk bed'],
      couch: ['sofa', 'couch', 'loveseat', 'sectional', 'settee'],
      mirror: ['mirror', 'looking glass', 'wall mirror', 'floor mirror'],
      picture: ['picture', 'painting', 'artwork', 'frame', 'wall art', 'canvas', 'poster'],
      plant: ['plant', 'potted plant', 'houseplant', 'planter', 'flower pot', 'vase'],
      shelf: ['shelf', 'bookshelf', 'shelving', 'bookcase', 'shelving unit']
    };

    // Find the best matching furniture type
    let bestMatch = null;
    let highestScore = 0;

    for (const [furnitureType, keywords] of Object.entries(furnitureTypes)) {
      for (const detection of allDetections) {
        for (const keyword of keywords) {
          if (detection.name.includes(keyword) && detection.score > highestScore) {
            bestMatch = furnitureType;
            highestScore = detection.score;
          }
        }
      }
    }

    if (bestMatch && highestScore > 0.5) {
      console.log(`Cloud Vision API: Detected ${bestMatch} with ${(highestScore * 100).toFixed(1)}% confidence`);
      return {
        detected: true,
        furnitureType: bestMatch,
        confidence: highestScore,
        labels: labels.slice(0, 5).map(l => l.description),
        message: `Detected ${bestMatch} with ${(highestScore * 100).toFixed(1)}% confidence`
      };
    } else {
      console.log('Cloud Vision API: No furniture detected with sufficient confidence');
      return {
        detected: false,
        furnitureType: null,
        confidence: highestScore,
        labels: labels.slice(0, 5).map(l => l.description),
        message: 'Could not confidently identify furniture type'
      };
    }

  } catch (error) {
    console.error('Cloud Vision API: Error during detection:', error);
    return {
      detected: false,
      furnitureType: null,
      confidence: 0,
      labels: [],
      message: `Detection failed: ${error.message}`
    };
  }
};

/**
 * Map detected furniture type to available 3D model
 * @param {string} furnitureType - Detected furniture type
 * @returns {string} Model name from MODEL_NAMES
 */
export const mapFurnitureToModel = (furnitureType) => {
  // Direct mapping to MODEL_REGISTRY keys
  const modelMapping = {
    chair: 'Chair',
    table: 'Table',
    bed: 'Bed',
    couch: 'Couch',
    mirror: 'Mirror',
    picture: 'Picture',
    plant: 'Plant',
    shelf: 'Shelf'
  };

  return modelMapping[furnitureType] || 'Chair'; // Default to Chair
};
