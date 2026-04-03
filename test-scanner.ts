import { GoogleGenAI, Type } from "@google/genai";

async function testExtraction() {
    const apiKey = process.env.GEMINI_API_KEY || process.env.VITE_API_KEY || "";
    const client = new GoogleGenAI({ apiKey });

    // Create a 1x1 base64 string
    const cleanFront = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

    const parts: any[] = [
        {
            inlineData: {
                mimeType: 'image/jpeg',
                data: cleanFront
            }
        },
        {
            text: "Analyze this business card carefully. It might be slightly blurry or at an angle, so use your vision capabilities to accurately transcribe everything. Extract the contact details into a JSON object. Extract ALL email addresses found into an array. \n\nFields required: \n- name: The person's full name. \n- company: The company name. \n- mobile: The phone number(s). \n- emails: An array of all email addresses found. \n- website: The website URL (e.g., www.example.com). \n- address: The full physical address. \n- designation: Job title or position. \n- services: A comma-separated list of services, tours, or destinations mentioned on the card. \n\nIf a field is not found, return empty string/array."
        }
    ];

    try {
        const response = await client.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: parts,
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

        console.log("Raw Response Text:", response.text);
        const parsed = JSON.parse(response.text || "{}");
        console.log("Parsed JSON:", parsed);
    } catch (error) {
        console.error("Gemini Vision Error:", error);
    }
}

testExtraction();
