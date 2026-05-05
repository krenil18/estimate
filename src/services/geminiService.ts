import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export interface JewelryEstimation {
  estimatedVolumeCm3: number;
  estimatedDiamondCarats: number;
  detectedStoneCount: number;
  detectedStoneSizeMm: number;
  designBrief: string;
  isHollow: boolean;
}

export async function estimateJewelryWeight(
  imageBase64: string,
  dimensions?: { widthMm?: number; heightMm?: number; depthMm?: number; ringSize?: string },
  diamondDetails?: { count?: number; averageSizeMm?: number }
): Promise<JewelryEstimation> {
  const prompt = `
    You are a master jewelry manufacturer and CAD estimator. Analyze this image with extreme precision.
    
    Step 1: Identify Category
    Is it a Ring, Pendant, Pair of Earrings, Bracelet, or Bangle?
    
    Step 2: Structural Analysis
    Analyze the cross-section. Is it solid cast high-polish, or is it stamped/hollow/filigree? 
    - Solid Ladies Ring: ~0.35 - 0.55 cm³
    - Mens Heavy Ring: ~0.8 - 1.5 cm³
    - Light Pendant: ~0.15 - 0.3 cm³
    Adjust volume estimation based on visual thickness compared to standard jewelry sizes.

    Step 3: Stone Counting
    Count the visible diamonds/gemstones as accurately as possible. 
    Estimate their diameter in mm (e.g. 1.2mm, 2.5mm, etc.).
    User Provided Dimensions for context: ${JSON.stringify(dimensions || "None")}
    
    Step 4: Calculation
    - Volume (cm³): The total metal displacement.
    - Stone Weight (ct): Calculate based on detected count and size.
    
    User input overrides for Diamond: ${JSON.stringify(diamondDetails || "None")}

    Be conservative and professional. Avoid over-estimating.
  `;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [
      {
        parts: [
          { text: prompt },
          {
            inlineData: {
              mimeType: "image/jpeg",
              data: imageBase64.split(",")[1] || imageBase64,
            },
          },
        ],
      },
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          estimatedVolumeCm3: {
            type: Type.NUMBER,
            description: "Estimated metal volume in cm³",
          },
          estimatedDiamondCarats: {
            type: Type.NUMBER,
            description: "Calculated total carat weight for stones",
          },
          detectedStoneCount: {
            type: Type.NUMBER,
            description: "Number of stones seen",
          },
          detectedStoneSizeMm: {
            type: Type.NUMBER,
            description: "Average diameter of stones in mm",
          },
          designBrief: {
            type: Type.STRING,
            description: "Brief technical summary (e.g. 'Solid 2mm band with halo setting')",
          },
          isHollow: {
            type: Type.BOOLEAN,
            description: "True if the piece appears hollow or thin-walled",
          },
        },
        required: ["estimatedVolumeCm3", "estimatedDiamondCarats", "detectedStoneCount", "detectedStoneSizeMm", "designBrief", "isHollow"],
      },
    },
  });

  const text = response.text;
  if (!text) throw new Error("No response from AI");
  
  try {
    return JSON.parse(text) as JewelryEstimation;
  } catch (e) {
    console.error("Failed to parse AI response:", text);
    throw new Error("Invalid response from estimation service");
  }
}
