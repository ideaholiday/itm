import { GoogleGenAI } from "@google/genai";

async function test() {
  const client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });
  
  try {
    const models = await client.models.list();
    // Print out models, look for 'flash'
    let count = 0;
    for await (const model of models) {
      if (model.name?.includes('flash') || model.name?.includes('gemini')) {
        console.log("Model:", model.name);
      }
      count++;
    }
  } catch (error) {
    console.error("API Error details:", error);
  }
}

test();
