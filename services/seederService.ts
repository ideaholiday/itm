
import { adminService } from './adminService';
import { Destination, Activity, Transfer, Hotel, TourismType, DestinationCategory } from '../types';
import { GoogleGenAI } from "@google/genai";

// Lazy initialization to prevent crashing the bundle when API key is missing
let _ai: GoogleGenAI | null = null;
const getAI = () => {
    if (!_ai) {
        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) {
            console.warn("Gemini API Key is missing. Seeder AI features are unavailable.");
            return null;
        }
        _ai = new GoogleGenAI({ apiKey });
    }
    return _ai;
};

export const seederService = {
    async generateAndSeedCities(category: 'Domestic' | 'International', count: number = 50) {
        console.log(`Generating ${count} ${category} cities...`);

        const prompt = `Generate a JSON array of ${count} popular tourism cities for ${category === 'Domestic' ? 'India' : 'International destinations outside India'}. 
        Each object must follow this TypeScript interface:
        interface Destination {
            name: string;
            country: string;
            currency: string;
            timezone: string;
            latitude: number;
            longitude: number;
            description: string;
            tourism_type: 'heritage' | 'hill_station' | 'religious' | 'beach' | 'wildlife' | 'metro' | 'desert' | 'cultural' | 'adventure' | 'nature' | 'other';
            category: '${category}';
            isActive: true;
            imageUrl: string;
        }
        
        Important: 
        - Provide realistic Latitude and Longitude.
        - Description should be a small engaging blurb (1-2 sentences) about what guests can explore (beaches, culture, etc).
        - imageUrl should be a picsum.photos URL like https://picsum.photos/seed/{cityname}/600/600.
        - Return ONLY the JSON array.`;

        try {
            const client = getAI();
            if (!client) {
                throw new Error("Gemini API Key is not configured. Cannot seed cities.");
            }
            const response = await client.models.generateContent({
                model: "gemini-3.1-flash-lite-preview",
                contents: [{ parts: [{ text: prompt }] }],
                config: {
                    responseMimeType: "application/json"
                }
            });

            const cities: Destination[] = JSON.parse(response.text || '[]');

            for (const city of cities) {
                // Ensure ID is empty so adminService generates it
                const payload = { ...city, id: '' };
                await adminService.saveDestination(payload);
            }

            return cities.length;
        } catch (err) {
            console.error("Error generating cities:", err);
            throw err;
        }
    },

    async seedDestinations() {
        // This is the legacy seeder, we'll keep it but mostly use the AI one now
        const INITIAL_CITIES: Destination[] = [
            { id: '', name: 'Delhi', country: 'India', currency: 'INR', timezone: 'GMT+5:30', latitude: 28.6139, longitude: 77.2090, tourism_type: 'metro', category: 'Domestic', description: 'Explore the heart of India with its historic monuments and vibrant street food.', imageUrl: 'https://picsum.photos/seed/delhi/600/600', isActive: true },
            { id: '', name: 'Agra', country: 'India', currency: 'INR', timezone: 'GMT+5:30', latitude: 27.1767, longitude: 78.0081, tourism_type: 'heritage', category: 'Domestic', description: 'Home of the Taj Mahal, explore the Mughal architecture and heritage.', imageUrl: 'https://picsum.photos/seed/agra/600/600', isActive: true },
        ];

        for (const dest of INITIAL_CITIES) {
            await adminService.saveDestination(dest);
        }
    }
};
