import { GoogleGenAI, Type } from "@google/genai";

async function test() {
    const client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

    const base64Image = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

    const parts = [
        {
            inlineData: {
                mimeType: 'image/png',
                data: base64Image
            }
        },
        {
            text: "Analyze this business card."
        }
    ];

    try {
        console.log("Testing gemini-2.5-flash with { parts }...");
        const response = await client.models.generateContent({
            model: 'gemini-2.5-flash',
            // The issue could be { parts } instead of parts or [ { parts } ]
            contents: parts,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        name: { type: Type.STRING },
                    }
                }
            }
        });

        console.log("Success! Response:", response.text);
    } catch (error) {
        console.error("API Error details:", error);
    }
}

test();
