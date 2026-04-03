import { GoogleGenAI } from "@google/genai";

// Helper to safely get the AI instance only when needed
const getAIClient = () => {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY || "";
  return new GoogleGenAI({ apiKey });
};

export const generateItinerary = async (
  destination: string,
  duration: string,
  type: string,
  travelDate: string,
  hotelCategory: string,
  preferences: string
): Promise<string> => {
  const client = getAIClient();
  try {
    const prompt = `
      Act as a B2B Travel Expert. Create a highly detailed, day-by-day itinerary summary for a trip to ${destination}.
      Duration: ${duration}, Start Date: ${travelDate}, Style: ${type}, Hotel: ${hotelCategory}, Interests: ${preferences || 'Standard highlights'}
    `;
    const result = await client.models.generateContent({
      model: "models/gemini-2.5-flash",
      contents: prompt
    });
    return result.text || "No content generated.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Error generating itinerary. Please try again later.";
  }
};

export const extractBusinessCardData = async (_f: string, _b?: string | null): Promise<any> => {
  // This is now handled server-side in server.ts
  throw new Error("extractBusinessCardData should be called via the server endpoint.");
};
