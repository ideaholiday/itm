
import { GoogleGenAI } from "@google/genai";
import * as functions from 'firebase-functions';

// Safe initialization of Gemini
// If key is missing, we won't crash, we just won't use AI.
const getGeminiClient = () => {
    try {
        const key = process.env.API_KEY || (functions as any).config().gemini?.key;
        if (!key) return null;
        return new GoogleGenAI({ apiKey: key });
    } catch (e) {
        console.warn("Failed to init Gemini Client:", e);
        return null;
    }
};

export const generateEmailContent = async (
    type: 'BOOKING_CONFIRMATION' | 'PAYMENT_RECEIPT' | 'QUOTE' | 'CANCELLATION',
    data: any
): Promise<{ subject: string; email_body_html: string }> => {

    // Default / Fallback Content (Used if AI fails or Key missing)
    const fallbackContent = {
        subject: `Update: Booking #${data.uniqueRefNo || 'Ref'} - ${type.replace('_', ' ')}`,
        email_body_html: `
            <div style="font-family: Arial, sans-serif; color: #333;">
                <h2>${type.replace('_', ' ')}</h2>
                <p>Dear ${data.agentName || 'Partner'},</p>
                <p>Please find the details below regarding the booking for <strong>${data.destination || 'your destination'}</strong>.</p>
                
                <div style="background: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
                    <p><strong>Ref No:</strong> ${data.uniqueRefNo || '-'}</p>
                    <p><strong>Guest:</strong> ${data.leadGuestName || 'Guest'}</p>
                    <p><strong>Travel Date:</strong> ${data.travelDate || '-'}</p>
                    <p><strong>Status:</strong> ${data.status || 'Updated'}</p>
                </div>

                <p>Please log in to your Idea Tour Maker dashboard to view full details and download vouchers.</p>
                
                <br>
                <p>Best Regards,<br><strong>Idea Holiday Team</strong><br>info@ideaholiday.com</p>
            </div>
        `
    };

    try {
        const genAI = getGeminiClient();

        // If no API key, return fallback immediately
        if (!genAI) {
            console.warn("Gemini API Key missing. Using fallback email template.");
            return fallbackContent;
        }

        const safeData = {
            uniqueRefNo: data.uniqueRefNo || 'N/A',
            agentName: data.agentName || 'Partner',
            destination: data.destination || 'Destination',
            travelDate: data.travelDate,
            paxCount: data.paxCount,
            sellingPrice: data.sellingPrice,
            currency: data.currency,
            status: data.status,
            serviceDetails: data.serviceDetails || (data.itinerary ? `${data.itinerary.length} Days Trip` : ''),
            companyName: data.companyName || 'Travel Agency'
        };

        const contextStr = JSON.stringify(safeData, null, 2);

        const prompt = `
        You are an email content generator for "Idea Holiday Pvt Ltd.", a B2B travel platform.
        TASK: Generate a professional B2B email for a Travel Agent.
        TYPE: ${type}
        DATA: ${contextStr}

        RULES:
        1. Return JSON ONLY: { "subject": "string", "email_body_html": "string" }
        2. HTML must be clean, use inline CSS.
        3. Signature: Team Idea Holiday.
        `;

        const response = await genAI.models.generateContent({
            model: 'models/gemini-2.5-flash',
            contents: prompt,
            config: {
                responseMimeType: 'application/json'
            }
        });

        const text = response.text;
        if (!text) throw new Error("Empty AI response");

        return JSON.parse(text);

    } catch (error) {
        console.error("AI Generation Failed (Using Fallback):", error);
        return fallbackContent;
    }
};
