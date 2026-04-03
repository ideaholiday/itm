import { GoogleGenAI, Type } from "@google/genai";
import * as fs from 'fs';

async function test() {
  const client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });
  
  // Create a dummy simple image (1x1 red pixel base64) to send
  const base64Image = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
  
  const parts = [
    {
      inlineData: {
        mimeType: 'image/png',
        data: base64Image
      }
    },
    {
      text: "Analyze this business card carefully. Extract the contact details into a JSON object. Fields required: name, company, mobile, emails (array of strings), website, address, designation, services. If a field is not found, return empty string/array."
    }
  ];

  try {
    console.log("Sending request to gemini-2.5-flash...");
    const response = await client.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: { parts },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            company: { type: Type.STRING },
            mobile: { type: Type.STRING },
            emails: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            website: { type: Type.STRING },
            address: { type: Type.STRING },
            designation: { type: Type.STRING },
            services: { type: Type.STRING }
          }
        }
      }
    });

    console.log("Response:", response.text);
  } catch (error) {
    console.error("API Error details:", error);
  }
}

test();
