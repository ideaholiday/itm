import { GoogleGenAI } from "@google/genai";
const apiKey = process.env.GEMINI_API_KEY || "";
try {
  const client = new GoogleGenAI({ apiKey });
  console.log("Client created successfully");
} catch (e) {
  console.error("Error creating client:", e);
}
