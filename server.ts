import express, { Request, Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import axios from 'axios';
import cors from 'cors';
import crypto from 'crypto';
import fs from 'fs';
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from 'vite';
import admin from 'firebase-admin';

import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import multer from 'multer';
import * as xlsx from 'xlsx';
import csv from 'csv-parser';
import { Readable } from 'stream';
import { google } from 'googleapis';
import nodemailer from 'nodemailer';
import { WhatsAppService } from './services/whatsappService.js';

const upload = multer({ storage: multer.memoryStorage() });

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load .env with explicit path for better reliability
let envPath = join(__dirname, '.env');
// Fallback check: if not in current, check parent (common if running from a subfolder)
if (!fs.existsSync(envPath)) {
    const parentEnv = join(__dirname, '..', '.env');
    if (fs.existsSync(parentEnv)) envPath = parentEnv;
}

dotenv.config({ path: envPath });
// Second attempt with default logic for any other env var sources
dotenv.config();

// TBO Passenger Validation
import { validateAllPassengers, sanitizePassenger } from './utils/passengerValidation';
import { getHotelErrorSummary, sanitizeHotelGuest, validateHotelGuest } from './utils/hotelValidation';
import { resolveCityAlias, normalizeCityName } from './utils/tboCityUtils';

// Initialize Firebase Admin
if (!admin.apps.length) {
    admin.initializeApp({
        projectId: 'ideaholidaytourmaker'
    });
}
const db = admin.firestore();
db.settings({ ignoreUndefinedProperties: true });

const app = express();
// Middleware to parse JSON bodies with a higher limit for image uploads
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use(cors());

const PORT = parseInt(process.env.PORT || '3001', 10);
// 🎯 FIXED: Updated default GATEWAY_URL to static IP to avoid HTTPS/DNS issues observed in production
const GATEWAY_URL = (process.env.GATEWAY_URL || 'http://35.244.19.17').trim().replace(/\/+$/, '');
const GATEWAY_API_KEY = (process.env.GATEWAY_API_KEY || '').trim();
const GEMINI_API_KEY = (process.env.GEMINI_API_KEY || '').trim();
const WHATSAPP_BASE_URL = (process.env.WHATSAPP_BASE_URL || 'https://graph.facebook.com').trim().replace(/\/+$/, '');
const WHATSAPP_API_VERSION = (process.env.WHATSAPP_API_VERSION || 'v22.0').trim();
const WHATSAPP_PHONE_NUMBER_ID = (process.env.WHATSAPP_PHONE_NUMBER_ID || '1091999820653021').trim();
const WHATSAPP_ACCESS_TOKEN = (process.env.WHATSAPP_ACCESS_TOKEN || '').trim();
const WHATSAPP_DEFAULT_COUNTRY_CODE = (process.env.WHATSAPP_DEFAULT_COUNTRY_CODE || '91').trim();

// Debug check for WhatsApp config (sanitized)
const WHATSAPP_ENABLED = (() => {
    const rawFlag = `${process.env.WHATSAPP_CLOUD_API_ENABLED || ''}`.trim().toLowerCase();
    if (rawFlag === 'true') return true;
    if (rawFlag === 'false') return false;
    return Boolean(WHATSAPP_PHONE_NUMBER_ID && WHATSAPP_ACCESS_TOKEN);
})();

const WHATSAPP_WEBHOOK_VERIFY_TOKEN = (process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN || '').trim();

async function sendWhatsAppMessage(to: string, message: string) {
    if (!WHATSAPP_ENABLED) return null;
    const normalizedPhone = WhatsAppService.formatNumber(to);
    const endpoint = `${WHATSAPP_BASE_URL}/${WHATSAPP_API_VERSION || 'v22.0'}/${WHATSAPP_PHONE_NUMBER_ID}/messages`;

    const payload = {
        messaging_product: 'whatsapp',
        to: normalizedPhone,
        type: 'text',
        text: { body: message }
    };

    const response = await axios.post(endpoint, payload, {
        headers: { Authorization: `Bearer ${WHATSAPP_ACCESS_TOKEN}` }
    });

    return response.data;
}

// Gmail API Configuration
const GMAIL_CLIENT_ID = process.env.GMAIL_CLIENT_ID || "";
const GMAIL_CLIENT_SECRET = process.env.GMAIL_CLIENT_SECRET || "";
const GMAIL_REFRESH_TOKEN = process.env.GMAIL_REFRESH_TOKEN || "";
const GMAIL_REDIRECT_URI = "https://developers.google.com/oauthplayground";

async function sendEmail(to: string, subject: string, body: string, logId?: string) {
    try {
        const oauth2Client = new google.auth.OAuth2(GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, GMAIL_REDIRECT_URI);
        oauth2Client.setCredentials({ refresh_token: GMAIL_REFRESH_TOKEN });

        const gmail = google.gmail({ version: 'v1', auth: oauth2Client });

        // Add tracking pixel if logId is provided
        let finalBody = body;
        if (logId) {
            const trackingUrl = `${process.env.APP_URL || 'http://localhost:3000'}/api/v1/emails/track/${logId}`;
            finalBody += `<img src="${trackingUrl}" width="1" height="1" style="display:none;" />`;
        }

        const utf8Subject = `=?utf-8?B?${Buffer.from(subject).toString('base64')}?=`;
        const messageParts = [
            `To: ${to}`,
            `Subject: ${utf8Subject}`,
            "MIME-Version: 1.0",
            "Content-Type: text/html; charset=utf-8",
            "",
            finalBody
        ];
        const message = messageParts.join('\r\n');
        const encodedMessage = Buffer.from(message).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

        const res = await gmail.users.messages.send({
            userId: 'me',
            requestBody: { raw: encodedMessage }
        });

        return res.data;
    } catch (error: any) {
        console.error("Gmail Send Error:", error.message);
        throw error;
    }
}

async function assignLeadToAgent(leadId: string) {
    try {
        const leadRef = db.collection('leads').doc(leadId);
        const leadDoc = await leadRef.get();
        if (!leadDoc.exists || leadDoc.data()?.assigned_agent_id) return;

        // Find STAFF users to assign
        const staffSnapshot = await db.collection('users').where('role', '==', 'STAFF').limit(1).get();
        if (!staffSnapshot.empty) {
            const staff = staffSnapshot.docs[0];
            await leadRef.update({
                assigned_agent_id: staff.id,
                status: 'Interested',
                updatedAt: admin.firestore.FieldValue.serverTimestamp()
            });
            console.log(`Auto-assigned lead ${leadId} to Staff ${staff.id}`);
        }
    } catch (error) {
        console.error('Auto-assignment error:', error);
    }
}

// Email Tracking Pixel
app.get('/api/v1/emails/track/:logId', async (req: Request, res: Response) => {
    try {
        const logId = req.params.logId as string;
        const logRef = db.collection('email_logs').doc(logId);
        const logDoc = await logRef.get();
        
        await logRef.update({
            status: 'opened',
            openedAt: admin.firestore.FieldValue.serverTimestamp()
        });

        if (logDoc.exists) {
            const { phone } = logDoc.data()!;
            if (phone) await assignLeadToAgent(phone);
        }
        
        // Return 1x1 transparent PNG
        const pixel = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==', 'base64');
        res.writeHead(200, {
            'Content-Type': 'image/png',
            'Content-Length': pixel.length,
            'Cache-Control': 'no-cache, no-store, must-revalidate'
        });
        res.end(pixel);
    } catch (error) {
        res.status(404).end();
    }
});

// Removed normalizeWhatsAppPhone - use WhatsAppService.formatNumber instead

// Health check endpoint
app.get('/api/v1/health/db', async (req: Request, res: Response) => {
    try {
        const collections = await db.listCollections();
        res.json({ status: 'OK', collections: collections.map(c => c.id) });
    } catch (error: any) {
        res.status(500).json({ error: 'Firestore listCollections failed', details: error.message, stack: error.stack });
    }
});


app.get('/api/agent/booking-logs', async (req: Request, res: Response) => {
    try {
        const agentId = req.query.agentId as string;
        if (!agentId) return res.status(400).json({ error: 'agentId is required' });

        const snapshot = await db.collection('booking_logs')
            .where('agentId', '==', agentId)
            .limit(100)
            .get();

        const logs = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        })) as any[];

        // Sort in memory to avoid mandatory composite index
        logs.sort((a, b) => {
            const timeA = new Date(a.timestamp).getTime();
            const timeB = new Date(b.timestamp).getTime();
            return timeB - timeA;
        });

        res.json({ logs });
    } catch (error: any) {
        console.error('Failed to fetch booking logs:', error);
        res.status(500).json({ error: 'Failed to fetch booking logs', details: error.message });
    }
});

// Helper to sanitize data for Firestore (replaces dots in keys and removes undefined)
function sanitizeFirestoreData(data: any): any {
    if (data === null || data === undefined) return null;
    if (Array.isArray(data)) return data.map(sanitizeFirestoreData);
    if (typeof data === 'object' && !(data instanceof Date)) {
        const result: any = {};
        for (const key in data) {
            const value = data[key];
            if (value !== undefined) {
                // Replace dots in keys with underscores for Firestore compatibility
                const cleanKey = key.replace(/\./g, '_');
                result[cleanKey] = sanitizeFirestoreData(value);
            }
        }
        return result;
    }
    return data;
}

// Centralized logging helper for TBO transactions
async function logBookingTransaction(data: {
    agentId: string;
    type: 'FLIGHT' | 'HOTEL';
    action: string;
    request: any;
    response: any;
    error?: any;
    traceId?: string;
    bookingId?: string;
    status: 'SUCCESS' | 'ERROR' | 'EMPTY';
}) {
    try {
        const logId = `LOG_${Date.now()}_${Math.random().toString(36).substring(7)}`;
        await db.collection('booking_logs').doc(logId).set({
            ...data,
            logId,
            request: JSON.stringify(data.request),
            response: JSON.stringify(data.response),
            error: data.error ? JSON.stringify(data.error) : null,
            timestamp: new Date().toISOString(),
        });
        return logId;
    } catch (err) {
        console.error('Failed to log booking transaction:', err);
    }
}


// --- Data ---
const DESTINATIONS = [
    { id: '1', name: 'Delhi', state: 'Delhi', country: 'India', currency: 'INR', timezone: 'GMT+5:30', latitude: 28.6139, longitude: 77.2090, tourism_type: 'metro', category: 'Domestic', description: 'Capital city with historic monuments.', imageUrl: 'https://picsum.photos/seed/delhi/600/600', isActive: true },
    { id: '2', name: 'Agra', state: 'Uttar Pradesh', country: 'India', currency: 'INR', timezone: 'GMT+5:30', latitude: 27.1767, longitude: 78.0081, tourism_type: 'heritage', category: 'Domestic', description: 'Home of the Taj Mahal.', imageUrl: 'https://picsum.photos/seed/agra/600/600', isActive: true },
    { id: '3', name: 'Jaipur', state: 'Rajasthan', country: 'India', currency: 'INR', timezone: 'GMT+5:30', latitude: 26.9124, longitude: 75.7873, tourism_type: 'heritage', category: 'Domestic', description: 'The Pink City.', imageUrl: 'https://picsum.photos/seed/jaipur/600/600', isActive: true },
    { id: '4', name: 'Udaipur', state: 'Rajasthan', country: 'India', currency: 'INR', timezone: 'GMT+5:30', latitude: 24.5854, longitude: 73.7125, tourism_type: 'heritage', category: 'Domestic', description: 'City of Lakes.', imageUrl: 'https://picsum.photos/seed/udaipur/600/600', isActive: true },
    { id: '5', name: 'Mumbai', state: 'Maharashtra', country: 'India', currency: 'INR', timezone: 'GMT+5:30', latitude: 19.0760, longitude: 72.8777, tourism_type: 'metro', category: 'Domestic', description: 'Financial capital of India.', imageUrl: 'https://picsum.photos/seed/mumbai/600/600', isActive: true },
    { id: '6', name: 'Pune', state: 'Maharashtra', country: 'India', currency: 'INR', timezone: 'GMT+5:30', latitude: 18.5204, longitude: 73.8567, tourism_type: 'metro', category: 'Domestic', description: 'Cultural capital of Maharashtra.', imageUrl: 'https://picsum.photos/seed/pune/600/600', isActive: true },
    { id: '7', name: 'Goa', state: 'Goa', country: 'India', currency: 'INR', timezone: 'GMT+5:30', latitude: 15.2993, longitude: 74.1240, tourism_type: 'beach', category: 'Domestic', description: 'Famous for beaches and nightlife.', imageUrl: 'https://picsum.photos/seed/goa/600/600', isActive: true },
    { id: '8', name: 'Bangalore', state: 'Karnataka', country: 'India', currency: 'INR', timezone: 'GMT+5:30', latitude: 12.9716, longitude: 77.5946, tourism_type: 'metro', category: 'Domestic', description: 'Silicon Valley of India.', imageUrl: 'https://picsum.photos/seed/bangalore/600/600', isActive: true },
    { id: '9', name: 'Chennai', state: 'Tamil Nadu', country: 'India', currency: 'INR', timezone: 'GMT+5:30', latitude: 13.0827, longitude: 80.2707, tourism_type: 'metro', category: 'Domestic', description: 'Gateway to South India.', imageUrl: 'https://picsum.photos/seed/chennai/600/600', isActive: true },
    { id: '10', name: 'Kolkata', state: 'West Bengal', country: 'India', currency: 'INR', timezone: 'GMT+5:30', latitude: 22.5726, longitude: 88.3639, tourism_type: 'metro', category: 'Domestic', description: 'City of Joy.', imageUrl: 'https://picsum.photos/seed/kolkata/600/600', isActive: true },
    { id: '11', name: 'Varanasi', state: 'Uttar Pradesh', country: 'India', currency: 'INR', timezone: 'GMT+5:30', latitude: 25.3176, longitude: 82.9739, tourism_type: 'religious', category: 'Domestic', description: 'Spiritual capital of India.', imageUrl: 'https://picsum.photos/seed/varanasi/600/600', isActive: true },
    { id: '12', name: 'Manali', state: 'Himachal Pradesh', country: 'India', currency: 'INR', timezone: 'GMT+5:30', latitude: 32.2432, longitude: 77.1892, tourism_type: 'hill_station', category: 'Domestic', description: 'Popular hill station.', imageUrl: 'https://picsum.photos/seed/manali/600/600', isActive: true },
    { id: '13', name: 'Shimla', state: 'Himachal Pradesh', country: 'India', currency: 'INR', timezone: 'GMT+5:30', latitude: 31.1048, longitude: 77.1734, tourism_type: 'hill_station', category: 'Domestic', description: 'Queen of Hills.', imageUrl: 'https://picsum.photos/seed/shimla/600/600', isActive: true },
    { id: '14', name: 'Leh', state: 'Ladakh', country: 'India', currency: 'INR', timezone: 'GMT+5:30', latitude: 34.1526, longitude: 77.5771, tourism_type: 'adventure', category: 'Domestic', description: 'High-altitude desert city.', imageUrl: 'https://picsum.photos/seed/leh/600/600', isActive: true },
    { id: '15', name: 'Srinagar', state: 'Jammu and Kashmir', country: 'India', currency: 'INR', timezone: 'GMT+5:30', latitude: 34.0837, longitude: 74.7973, tourism_type: 'hill_station', category: 'Domestic', description: 'Summer capital of J&K.', imageUrl: 'https://picsum.photos/seed/srinagar/600/600', isActive: true },
    { id: '16', name: 'Munnar', state: 'Kerala', country: 'India', currency: 'INR', timezone: 'GMT+5:30', latitude: 10.0889, longitude: 77.0595, tourism_type: 'hill_station', category: 'Domestic', description: 'Tea gardens and hills.', imageUrl: 'https://picsum.photos/seed/munnar/600/600', isActive: true },
    { id: '17', name: 'Ooty', state: 'Tamil Nadu', country: 'India', currency: 'INR', timezone: 'GMT+5:30', latitude: 11.4102, longitude: 76.6950, tourism_type: 'hill_station', category: 'Domestic', description: 'Queen of Hill Stations.', imageUrl: 'https://picsum.photos/seed/ooty/600/600', isActive: true },
    { id: '18', name: 'Darjeeling', state: 'West Bengal', country: 'India', currency: 'INR', timezone: 'GMT+5:30', latitude: 27.0410, longitude: 88.2663, tourism_type: 'hill_station', category: 'Domestic', description: 'Famous for tea and views.', imageUrl: 'https://picsum.photos/seed/darjeeling/600/600', isActive: true },
    { id: '19', name: 'Gangtok', state: 'Sikkim', country: 'India', currency: 'INR', timezone: 'GMT+5:30', latitude: 27.3389, longitude: 88.6065, tourism_type: 'hill_station', category: 'Domestic', description: 'Capital of Sikkim.', imageUrl: 'https://picsum.photos/seed/gangtok/600/600', isActive: true },
    { id: '20', name: 'Khajuraho', state: 'Madhya Pradesh', country: 'India', currency: 'INR', timezone: 'GMT+5:30', latitude: 24.8318, longitude: 79.9199, tourism_type: 'heritage', category: 'Domestic', description: 'Famous for erotic sculptures.', imageUrl: 'https://picsum.photos/seed/khajuraho/600/600', isActive: true },
    { id: '21', name: 'Hampi', state: 'Karnataka', country: 'India', currency: 'INR', timezone: 'GMT+5:30', latitude: 15.3350, longitude: 76.4600, tourism_type: 'heritage', category: 'Domestic', description: 'Ancient ruins of Vijayanagara.', imageUrl: 'https://picsum.photos/seed/hampi/600/600', isActive: true },
    { id: '22', name: 'Rishikesh', state: 'Uttarakhand', country: 'India', currency: 'INR', timezone: 'GMT+5:30', latitude: 30.0869, longitude: 78.2676, tourism_type: 'religious', category: 'Domestic', description: 'Yoga capital of the world.', imageUrl: 'https://picsum.photos/seed/rishikesh/600/600', isActive: true },
    { id: '23', name: 'Haridwar', state: 'Uttarakhand', country: 'India', currency: 'INR', timezone: 'GMT+5:30', latitude: 29.9457, longitude: 78.1642, tourism_type: 'religious', category: 'Domestic', description: 'Holy city on the Ganges.', imageUrl: 'https://picsum.photos/seed/haridwar/600/600', isActive: true },
    { id: '24', name: 'Jodhpur', state: 'Rajasthan', country: 'India', currency: 'INR', timezone: 'GMT+5:30', latitude: 26.2389, longitude: 73.0243, tourism_type: 'heritage', category: 'Domestic', description: 'The Blue City.', imageUrl: 'https://picsum.photos/seed/jodhpur/600/600', isActive: true },
    { id: '25', name: 'Ayodhya', state: 'Uttar Pradesh', country: 'India', currency: 'INR', timezone: 'GMT+5:30', latitude: 26.7922, longitude: 82.1998, tourism_type: 'religious', category: 'Domestic', description: 'Birthplace of Lord Rama.', imageUrl: 'https://picsum.photos/seed/ayodhya/600/600', isActive: true },
    { id: '26', name: 'Dubai', country: 'UAE', currency: 'AED', timezone: 'GMT+4', latitude: 25.2048, longitude: 55.2708, tourism_type: 'metro', category: 'International', description: 'Luxury shopping and modern architecture.', imageUrl: 'https://picsum.photos/seed/dubai/600/600', isActive: true },
    { id: '27', name: 'Singapore', country: 'Singapore', currency: 'SGD', timezone: 'GMT+8', latitude: 1.3521, longitude: 103.8198, tourism_type: 'metro', category: 'International', description: 'Global financial center and garden city.', imageUrl: 'https://picsum.photos/seed/singapore/600/600', isActive: true },
    { id: '28', name: 'Bangkok', country: 'Thailand', currency: 'THB', timezone: 'GMT+7', latitude: 13.7563, longitude: 100.5018, tourism_type: 'cultural', category: 'International', description: 'Vibrant street life and ornate shrines.', imageUrl: 'https://picsum.photos/seed/bangkok/600/600', isActive: true },
    { id: '29', name: 'Paris', country: 'France', currency: 'EUR', timezone: 'GMT+1', latitude: 48.8566, longitude: 2.3522, tourism_type: 'cultural', category: 'International', description: 'City of Love and global center for art and fashion.', imageUrl: 'https://picsum.photos/seed/paris/600/600', isActive: true },
    { id: '30', name: 'London', country: 'UK', currency: 'GBP', timezone: 'GMT+0', latitude: 51.5074, longitude: -0.1278, tourism_type: 'heritage', category: 'International', description: 'Historic capital with iconic landmarks.', imageUrl: 'https://picsum.photos/seed/london/600/600', isActive: true },
];

const ACTIVITIES = [
    { id: 1, city_id: '1', activity_name: 'Red Fort Visit', description: 'Explore the iconic Red Fort, a UNESCO World Heritage site and a symbol of India\'s rich history.', price: 500, duration_hours: 2, category: 'heritage', image_url: 'https://picsum.photos/seed/redfort/600/600' },
    { id: 2, city_id: '1', activity_name: 'Qutub Minar Tour', description: 'Visit the world\'s tallest brick minaret, an architectural marvel from the 12th century.', price: 400, duration_hours: 1.5, category: 'heritage', image_url: 'https://picsum.photos/seed/qutub/600/600' },
    { id: 3, city_id: '2', activity_name: 'Taj Mahal Visit', description: 'Witness the breathtaking beauty of the Taj Mahal, the ultimate monument of love.', price: 1100, duration_hours: 3, category: 'heritage', image_url: 'https://picsum.photos/seed/tajmahal/600/600' },
    { id: 4, city_id: '2', activity_name: 'Agra Fort Tour', description: 'Discover the massive red sandstone fort that served as the main residence of the Mughal emperors.', price: 600, duration_hours: 2, category: 'heritage', image_url: 'https://picsum.photos/seed/agrafort/600/600' },
    { id: 5, city_id: '3', activity_name: 'Amber Fort Visit', description: 'Enjoy a majestic elephant ride or jeep safari to the stunning Amber Fort in Jaipur.', price: 500, duration_hours: 3, category: 'heritage', image_url: 'https://picsum.photos/seed/amber/600/600' },
    { id: 6, city_id: '3', activity_name: 'Hawa Mahal View', description: 'Admire the unique five-story exterior of the Hawa Mahal, also known as the Palace of Winds.', price: 200, duration_hours: 1, category: 'sightseeing', image_url: 'https://picsum.photos/seed/hawa/600/600' },
    { id: 7, city_id: '7', activity_name: 'Baga Beach Water Sports', description: 'Experience thrill with parasailing, jet skiing, and banana boat rides at Baga Beach.', price: 1500, duration_hours: 2, category: 'adventure', image_url: 'https://picsum.photos/seed/baga/600/600' },
    { id: 8, city_id: '7', activity_name: 'Old Goa Churches', description: 'Visit the historic Basilica of Bom Jesus and Se Cathedral in the heart of Old Goa.', price: 0, duration_hours: 3, category: 'heritage', image_url: 'https://picsum.photos/seed/oldgoa/600/600' },
    { id: 9, city_id: '12', activity_name: 'Solang Valley Adventure', description: 'Paragliding, zorbing, and skiing in the beautiful Solang Valley near Manali.', price: 2500, duration_hours: 4, category: 'adventure', image_url: 'https://picsum.photos/seed/solang/600/600' },
    { id: 10, city_id: '4', activity_name: 'Lake Pichola Boat Ride', description: 'Enjoy a scenic boat ride on Lake Pichola with views of the City Palace and Jag Mandir.', price: 800, duration_hours: 1, category: 'nature', image_url: 'https://picsum.photos/seed/pichola/600/600' },
    { id: 11, city_id: '4', activity_name: 'City Palace Tour', description: 'Explore the grand City Palace complex, a blend of Rajasthani and Mughal architecture.', price: 600, duration_hours: 2, category: 'heritage', image_url: 'https://picsum.photos/seed/udaipurpalace/600/600' },
];

const TRANSFERS = [
    { id: 1, city_id: '1', transfer_name: 'Airport Pickup', vehicle_type: 'Sedan', price: 1200, description: 'Private pickup from Indira Gandhi International Airport (DEL) to your hotel.', image_url: 'https://picsum.photos/seed/cab/600/600' },
    { id: 2, city_id: '2', transfer_name: 'Railway Station Drop', vehicle_type: 'Innova', price: 800, description: 'Private drop from your hotel to Agra Cantt Railway Station.', image_url: 'https://picsum.photos/seed/cab2/600/600' },
    { id: 3, city_id: '3', transfer_name: 'Local Sightseeing (8h)', vehicle_type: 'Tempo Traveller', price: 4500, description: 'Full day private vehicle for local sightseeing in Jaipur.', image_url: 'https://picsum.photos/seed/tempo/600/600' },
    { id: 4, city_id: '4', transfer_name: 'Udaipur Airport Transfer', vehicle_type: 'SUV', price: 1500, description: 'Private transfer from Udaipur Airport to Lake City hotels.', image_url: 'https://picsum.photos/seed/suv/600/600' },
];

const SIGHTSEEING_POINTS = [
    { id: 1, city_id: '1', name: 'India Gate', description: 'A majestic war memorial dedicated to the soldiers of the British Indian Army.', image_url: 'https://picsum.photos/seed/indiagate/600/600', best_time_to_visit: 'Evening', entry_fee: 'Free' },
    { id: 2, city_id: '1', name: 'Lotus Temple', description: 'A Bahai House of Worship notable for its flowerlike shape.', image_url: 'https://picsum.photos/seed/lotus/600/600', best_time_to_visit: 'Morning', entry_fee: 'Free' },
    { id: 3, city_id: '2', name: 'Mehtab Bagh', description: 'A charbagh garden complex located on the north of the Taj Mahal.', image_url: 'https://picsum.photos/seed/mehtab/600/600', best_time_to_visit: 'Sunset', entry_fee: '₹200' },
    { id: 4, city_id: '12', name: 'Hadimba Devi Temple', description: 'An ancient cave temple surrounded by cedar forests at the foot of the Himalayas.', image_url: 'https://picsum.photos/seed/hadimba/600/600', best_time_to_visit: 'Morning', entry_fee: 'Free' },
    { id: 5, city_id: '12', name: 'Solang Valley', description: 'A side valley at the top of the Kullu Valley in Himachal Pradesh.', image_url: 'https://picsum.photos/seed/solang/600/600', best_time_to_visit: 'Daytime', entry_fee: 'Free' },
    { id: 6, city_id: '13', name: 'The Ridge', description: 'A large open space in the heart of Shimla, the capital city of Himachal Pradesh.', image_url: 'https://picsum.photos/seed/ridge/600/600', best_time_to_visit: 'Evening', entry_fee: 'Free' },
    { id: 7, city_id: '13', name: 'Jakhu Temple', description: 'An ancient temple in Shimla, dedicated to the Hindu deity Hanuman.', image_url: 'https://picsum.photos/seed/jakhu/600/600', best_time_to_visit: 'Morning', entry_fee: 'Free' },
    { id: 8, city_id: '3', name: 'Jantar Mantar', description: 'A collection of nineteen architectural astronomical instruments built by the Rajput king Sawai Jai Singh II.', image_url: 'https://picsum.photos/seed/jantar/600/600', best_time_to_visit: 'Daytime', entry_fee: '₹200' },
    { id: 9, city_id: '4', name: 'Jagdish Temple', description: 'A large Hindu temple in the middle of Udaipur, just outside the royal palace.', image_url: 'https://picsum.photos/seed/jagdish/600/600', best_time_to_visit: 'Morning', entry_fee: 'Free' },
];

const HOTELS = [
    { id: 1, city_id: '1', name: 'The Leela Palace', category: 'Luxury', costPrice: 15000, imageUrl: 'https://picsum.photos/seed/leela/600/600', description: 'Ultra-luxury hotel in New Delhi offering world-class amenities.' },
    { id: 2, city_id: '1', name: 'Radisson Blu', category: '5 Star', costPrice: 8000, imageUrl: 'https://picsum.photos/seed/radisson/600/600', description: 'Modern 5-star hotel with excellent dining and spa facilities.' },
    { id: 3, city_id: '2', name: 'ITC Mughal', category: '5 Star', costPrice: 9000, imageUrl: 'https://picsum.photos/seed/mughal/600/600', description: 'Luxury hotel near Taj Mahal inspired by Mughal architecture.' },
    { id: 4, city_id: '3', name: 'Fairmont Jaipur', category: 'Luxury', costPrice: 18000, imageUrl: 'https://picsum.photos/seed/fairmont/600/600', description: 'Grand palace hotel reflecting the heritage of Rajasthan.' },
    { id: 5, city_id: '12', name: 'Snow Valley Resorts', category: '4 Star', costPrice: 4500, imageUrl: 'https://picsum.photos/seed/hotel1/600/600', description: 'Luxury resort with stunning mountain views in Manali.' },
    { id: 6, city_id: '12', name: 'The Manali Inn', category: '3 Star', costPrice: 3200, imageUrl: 'https://picsum.photos/seed/hotel2/600/600', description: 'Comfortable stay near Mall Road with modern amenities.' },
    { id: 7, city_id: '13', name: 'Radisson Jass Shimla', category: '5 Star', costPrice: 9500, imageUrl: 'https://picsum.photos/seed/hotel4/600/600', description: 'Iconic luxury hotel offering panoramic views of the hills.' },
    { id: 8, city_id: '13', name: 'Hotel Willow Banks', category: '4 Star', costPrice: 5500, imageUrl: 'https://picsum.photos/seed/hotel5/600/600', description: 'Heritage hotel located on the famous Mall Road of Shimla.' },
    { id: 9, city_id: '4', name: 'The Oberoi Udaivilas', category: 'Luxury', costPrice: 35000, imageUrl: 'https://picsum.photos/seed/udaivilas/600/600', description: 'One of the world\'s best hotels, located on the banks of Lake Pichola.' },
    { id: 10, city_id: '2', name: 'Crystal Sarovar Premiere', category: '4 Star', costPrice: 5500, imageUrl: 'https://picsum.photos/seed/crystal/600/600', description: 'Modern hotel with a view of the Taj Mahal from the rooftop.' },
    { id: 11, city_id: '3', name: 'Hilton Jaipur', category: '5 Star', costPrice: 7500, imageUrl: 'https://picsum.photos/seed/hilton/600/600', description: 'Upscale hotel in the heart of the city with great amenities.' },
    { id: 12, city_id: '1', name: 'The Taj Mahal Hotel', category: 'Luxury', costPrice: 16000, imageUrl: 'https://picsum.photos/seed/tajdelhi/600/600', description: 'Historic luxury hotel in the heart of Lutyens\' Delhi.' },
];

const CAB_TYPES = [
    { id: 1, name: 'Sedan', per_km_rate: 12, base_price: 500, driver_allowance: 300 },
    { id: 2, name: 'SUV', per_km_rate: 18, base_price: 800, driver_allowance: 400 },
    { id: 3, name: 'Innova', per_km_rate: 22, base_price: 1000, driver_allowance: 500 },
    { id: 4, name: 'Tempo Traveller', per_km_rate: 35, base_price: 2000, driver_allowance: 800 },
];

// --- Helper Functions ---
function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Radius of the earth in km
    const dLat = deg2rad(lat2 - lat1);
    const dLon = deg2rad(lon2 - lon1);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const d = R * c; // Distance in km
    // Add 20% buffer for road distance
    return Math.round(d * 1.2 * 100) / 100;
}

function deg2rad(deg: number): number {
    return deg * (Math.PI / 180);
}

// --- API Routes ---

// Get Destinations (Unified)
app.get('/api/v1/agent/cities', (req: Request, res: Response) => {
    res.json(DESTINATIONS);
});

// Get Activities for a Destination
app.get('/api/v1/agent/cities/:id/activities', (req: Request, res: Response) => {
    const cityId = req.params.id;
    const activities = ACTIVITIES.filter(a => a.city_id === cityId);
    res.json(activities);
});

// Get Transfers for a Destination
app.get('/api/v1/agent/cities/:id/transfers', (req: Request, res: Response) => {
    const cityId = req.params.id;
    const transfers = TRANSFERS.filter(t => t.city_id === cityId);
    res.json(transfers);
});

// Get Sightseeing Points for a Destination
app.get('/api/v1/agent/cities/:id/sightseeing', (req: Request, res: Response) => {
    const cityId = req.params.id;
    const sightseeing = SIGHTSEEING_POINTS.filter(s => s.city_id === cityId);
    res.json(sightseeing);
});

// Get Hotels for a Destination
app.get('/api/v1/agent/cities/:id/hotels', (req: Request, res: Response) => {
    const cityId = req.params.id;
    const hotels = HOTELS.filter(h => h.city_id === cityId);
    res.json(hotels);
});

// --- POST/PUT Endpoints for Admin ---

// Add Destination
app.post('/api/v1/agent/cities', (req: Request, res: Response) => {
    const newCity = { id: (DESTINATIONS.length + 1).toString(), ...req.body };
    DESTINATIONS.push(newCity);
    res.json(newCity);
});

// Update Destination
app.put('/api/v1/agent/cities/:id', (req: Request, res: Response) => {
    const id = req.params.id;
    const index = DESTINATIONS.findIndex(c => c.id === id);
    if (index !== -1) {
        DESTINATIONS[index] = { ...DESTINATIONS[index], ...req.body };
        res.json(DESTINATIONS[index]);
    } else {
        res.status(404).json({ error: 'Destination not found' });
    }
});

// Add Activity
app.post('/api/v1/agent/cities/:id/activities', (req: Request, res: Response) => {
    const cityId = req.params.id;
    const newActivity = { id: ACTIVITIES.length + 1, city_id: cityId, ...req.body };
    ACTIVITIES.push(newActivity);
    res.json(newActivity);
});

// Update Activity
app.put('/api/v1/agent/activities/:id', (req: Request, res: Response) => {
    const id = parseInt(req.params.id as string);
    const index = ACTIVITIES.findIndex(a => a.id === id);
    if (index !== -1) {
        ACTIVITIES[index] = { ...ACTIVITIES[index], ...req.body };
        res.json(ACTIVITIES[index]);
    } else {
        res.status(404).json({ error: 'Activity not found' });
    }
});

// Add Transfer
app.post('/api/v1/agent/cities/:id/transfers', (req: Request, res: Response) => {
    const cityId = req.params.id;
    const newTransfer = { id: TRANSFERS.length + 1, city_id: cityId, ...req.body };
    TRANSFERS.push(newTransfer);
    res.json(newTransfer);
});

// Update Transfer
app.put('/api/v1/agent/transfers/:id', (req: Request, res: Response) => {
    const id = parseInt(req.params.id as string);
    const index = TRANSFERS.findIndex(t => t.id === id);
    if (index !== -1) {
        TRANSFERS[index] = { ...TRANSFERS[index], ...req.body };
        res.json(TRANSFERS[index]);
    } else {
        res.status(404).json({ error: 'Transfer not found' });
    }
});

// Add Sightseeing Point
app.post('/api/v1/agent/cities/:id/sightseeing', (req: Request, res: Response) => {
    const cityId = req.params.id;
    const newPoint = { id: SIGHTSEEING_POINTS.length + 1, city_id: cityId, ...req.body };
    SIGHTSEEING_POINTS.push(newPoint);
    res.json(newPoint);
});

// Update Sightseeing Point
app.put('/api/v1/agent/sightseeing/:id', (req: Request, res: Response) => {
    const id = parseInt(req.params.id as string);
    const index = SIGHTSEEING_POINTS.findIndex(s => s.id === id);
    if (index !== -1) {
        SIGHTSEEING_POINTS[index] = { ...SIGHTSEEING_POINTS[index], ...req.body };
        res.json(SIGHTSEEING_POINTS[index]);
    } else {
        res.status(404).json({ error: 'Sightseeing point not found' });
    }
});

// Get Cab Types
app.get('/api/v1/agent/cabs/types', (req: Request, res: Response) => {
    res.json(CAB_TYPES);
});

// Calculate Route
app.post('/api/v1/agent/distance/route', (req: Request, res: Response) => {
    const { city_ids } = req.body;

    if (!city_ids || !Array.isArray(city_ids) || city_ids.length < 2) {
        return res.status(400).json({ error: 'Invalid city_ids' });
    }

    let totalDistance = 0;
    const breakdown = [];

    for (let i = 0; i < city_ids.length - 1; i++) {
        const fromId = city_ids[i];
        const toId = city_ids[i + 1];

        const fromCity = DESTINATIONS.find(c => c.id === fromId);
        const toCity = DESTINATIONS.find(c => c.id === toId);

        if (fromCity && toCity) {
            const dist = haversineDistance(fromCity.latitude, fromCity.longitude, toCity.latitude, toCity.longitude);
            totalDistance += dist;
            breakdown.push({
                from_city_id: fromId,
                from_city_name: fromCity.name,
                to_city_id: toId,
                to_city_name: toCity.name,
                distance_km: dist
            });
        }
    }

    res.json({
        total_distance_km: Math.round(totalDistance * 100) / 100,
        breakdown
    });
});

// Calculate Price
app.post('/api/v1/agent/cabs/price', (req: Request, res: Response) => {
    const { cab_type_id, distance_km } = req.body;

    const cabType = CAB_TYPES.find(c => c.id === cab_type_id);

    if (!cabType) {
        return res.status(404).json({ error: 'Cab type not found' });
    }

    const price = (distance_km * cabType.per_km_rate) + cabType.base_price + cabType.driver_allowance;

    res.json({
        cab_type: cabType.name,
        distance_km,
        rate_per_km: cabType.per_km_rate,
        base_price: cabType.base_price,
        driver_allowance: cabType.driver_allowance,
        total_price: Math.round(price)
    });
});

// Save Itinerary (Mock)
app.post('/api/v1/agent/builder/save', (req: Request, res: Response) => {
    // In a real app, save to DB
    console.log('Saving itinerary:', req.body);
    res.json({ success: true, message: 'Itinerary saved successfully' });
});

// --- Visiting Card AI Scan (Server Side to avoid 413 and expose Key) ---
app.post('/api/v1/admin/visiting-cards/scan', async (req: Request, res: Response) => {
    try {
        const { frontImage, backImage } = req.body;
        if (!frontImage) {
            return res.status(400).json({ error: "Front image is required" });
        }

        const apiKey = GEMINI_API_KEY;
        const genAI = new GoogleGenAI({ apiKey });


        const cleanFront = frontImage.split(',')[1];
        const parts: any[] = [
            {
                inlineData: {
                    mimeType: 'image/jpeg',
                    data: cleanFront
                }
            }
        ];

        if (backImage) {
            const cleanBack = backImage.split(',')[1];
            parts.push({
                inlineData: {
                    mimeType: 'image/jpeg',
                    data: cleanBack
                }
            });
        }

        parts.push({
            text: "Analyze this business card carefully. Extract all contact details into a JSON object. Fields: name, company, mobile (extract ALL mobile/phone numbers, comma-separated), emails (extract ALL email addresses into a JSON array of strings), website, address, designation, services (comma-separated). Ensure all emails found anywhere on the card are included in the 'emails' array. If a field is not found, return empty string or empty array as appropriate."
        });

        console.log('Sending request to Gemini...');
        const result = await genAI.models.generateContent({
            model: "models/gemini-2.5-flash",
            contents: [{ role: 'user', parts }],
            config: {
                responseMimeType: "application/json"
            }
        });

        const responseText = result.text || "";
        console.log('Gemini response received:', responseText.substring(0, 100) + '...');

        // Strip markdown if present
        let text = responseText.trim();
        if (text.startsWith("```json")) text = text.substring(7);
        else if (text.startsWith("```")) text = text.substring(3);
        if (text.endsWith("```")) text = text.substring(0, text.length - 3);

        res.json(JSON.parse(text.trim()));
    } catch (error: any) {
        console.error("Server-side Scan Error:", error);
        res.status(500).json({ error: error.message || "Failed to scan card" });
    }
});

app.post('/api/v1/admin/visiting-cards/whatsapp', async (req: Request, res: Response) => {
    try {
        const { phone, message } = req.body;

        if (!phone || typeof phone !== 'string') {
            return res.status(400).json({ success: false, error: 'Phone number is required.' });
        }

        if (!message || typeof message !== 'string') {
            return res.status(400).json({ success: false, error: 'WhatsApp message is required.' });
        }

        if (!WHATSAPP_PHONE_NUMBER_ID || !WHATSAPP_ACCESS_TOKEN) {
            return res.status(500).json({ success: false, error: 'WhatsApp API is not configured on the server.' });
        }

        if (!WHATSAPP_ENABLED) {
            return res.status(503).json({ success: false, error: 'WhatsApp API is disabled in server configuration.' });
        }

        const normalizedPhone = WhatsAppService.formatNumber(phone);
        // Use v18.0 as it's the stable version most often used in documentation examples
        const activeApiVersion = WHATSAPP_API_VERSION || 'v18.0';
        const endpoint = `${WHATSAPP_BASE_URL}/${activeApiVersion}/${WHATSAPP_PHONE_NUMBER_ID}/messages`;

        console.log(`[WhatsApp] Sending to ${normalizedPhone} via ${endpoint}`);

        const response = await axios.post(
            endpoint,
            {
                messaging_product: 'whatsapp',
                recipient_type: 'individual',
                to: normalizedPhone,
                type: 'text',
                text: {
                    preview_url: false,
                    body: message
                }
            },
            {
                headers: {
                    Authorization: `Bearer ${WHATSAPP_ACCESS_TOKEN}`,
                    'Content-Type': 'application/json'
                },
                timeout: 20000
            }
        );

        res.json({
            success: true,
            message: 'WhatsApp message sent successfully.',
            data: response.data
        });
    } catch (error: any) {
        const apiError = error.response?.data?.error;
        const status = error.response?.status || 500;
        
        // Log full error for diagnostics
        console.error('--- WhatsApp API Error Details ---');
        console.error('Status:', status);
        console.error('Data:', JSON.stringify(error.response?.data, null, 2));
        console.error('Config URL:', error.config?.url);
        console.error('----------------------------------');

        const errorMessage =
            apiError?.error_user_msg ||
            apiError?.message ||
            error.message ||
            'Failed to send WhatsApp message.';

        // Define variables for diagnostics in case of error
        const apiVer = WHATSAPP_API_VERSION || 'v18.0';
        const apiEndpoint = `${WHATSAPP_BASE_URL}/${apiVer}/${WHATSAPP_PHONE_NUMBER_ID}/messages`;

        res.status(status).json({
            success: false,
            error: errorMessage,
            details: apiError || null,
            code: apiError?.code || null,
            subcode: apiError?.error_subcode || null,
            diagnostics: {
                apiVersion: apiVer,
                phoneId: WHATSAPP_PHONE_NUMBER_ID,
                endpoint: apiEndpoint
            }
        });
    }
});

app.post('/api/v1/admin/visiting-cards/email', async (req: Request, res: Response) => {
    try {
        const { to, subject, body, contactName } = req.body;
        
        if (!to || !subject || !body) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        const htmlBody = `
            <div style="font-family: Arial, sans-serif; color: #0f172a; line-height: 1.6;">
                ${body.replace(/\n/g, '<br>')}
            </div>
        `;

        await sendEmail(to, subject, htmlBody);

        res.json({
            success: true,
            message: 'Email sent successfully.'
        });
    } catch (error: any) {
        console.error('Visiting Card Email Error:', error);
        res.status(500).json({ error: error.message || 'Failed to send email' });
    }
});

app.get('/api/v1/admin/whatsapp/verify-config', async (req: Request, res: Response) => {
    try {
        if (!WHATSAPP_ACCESS_TOKEN || !WHATSAPP_PHONE_NUMBER_ID) {
            return res.json({
                success: false,
                error: 'Configuration missing',
                details: {
                    hasToken: !!WHATSAPP_ACCESS_TOKEN,
                    hasPhoneId: !!WHATSAPP_PHONE_NUMBER_ID
                }
            });
        }

        const activeApiVersion = WHATSAPP_API_VERSION || 'v18.0';
        const endpoint = `${WHATSAPP_BASE_URL}/${activeApiVersion}/${WHATSAPP_PHONE_NUMBER_ID}`;

        const response = await axios.get(endpoint, {
            headers: { Authorization: `Bearer ${WHATSAPP_ACCESS_TOKEN}` }
        });

        res.json({
            success: true,
            message: 'WhatsApp Configuration is valid.',
            data: response.data
        });
    } catch (error: any) {
        const apiError = error.response?.data?.error;
        res.status(error.response?.status || 500).json({
            success: false,
            error: apiError?.message || error.message || 'Verification failed',
            details: apiError || null,
            diagnostics: {
                apiVersion: WHATSAPP_API_VERSION,
                phoneId: WHATSAPP_PHONE_NUMBER_ID
            }
        });
    }
});

// --- WhatsApp CRM Admin Endpoints ---

// Get all conversations
app.get('/api/v1/admin/whatsapp/conversations', async (req: Request, res: Response) => {
    try {
        const [logsSnapshot, leadsSnapshot] = await Promise.all([
            db.collection('whatsapp_logs').orderBy('createdAt', 'desc').get(),
            db.collection('whatsapp_leads').get()
        ]);

        const leadsMap = new Map();
        leadsSnapshot.docs.forEach(doc => leadsMap.set(doc.id, doc.data()));

        const conversationsMap = new Map();
        logsSnapshot.docs.forEach(doc => {
            const data = doc.data();
            const phone = data.recipient_phone || data.from;
            if (!phone) return;

            if (!conversationsMap.has(phone)) {
                const lead = leadsMap.get(phone);
                conversationsMap.set(phone, {
                    phone,
                    name: lead?.name || 'Unknown',
                    lastMessage: data.body || 'Media message',
                    lastMessageTime: data.createdAt?.toDate?.() || new Date(data.createdAt),
                    unreadCount: data.direction === 'inbound' && !data.is_read ? 1 : 0
                });
            } else if (data.direction === 'inbound' && !data.is_read) {
                conversationsMap.get(phone).unreadCount++;
            }
        });

        res.json(Array.from(conversationsMap.values()));
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// Get chat history for a phone number
app.get('/api/v1/admin/whatsapp/chat/:phone', async (req: Request, res: Response) => {
    try {
        const { phone } = req.params;
        const snapshot = await db.collection('whatsapp_logs')
            .where('recipient_phone', '==', phone)
            .orderBy('createdAt', 'asc')
            .get();

        const inboundSnapshot = await db.collection('whatsapp_logs')
            .where('from', '==', phone)
            .orderBy('createdAt', 'asc')
            .get();
        
        let messages = [...snapshot.docs, ...inboundSnapshot.docs].map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                createdAt: data.createdAt?.toDate?.() || new Date(data.createdAt || Date.now())
            };
        });

        messages.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());

        // Mark as read
        const batch = db.batch();
        inboundSnapshot.docs.forEach(doc => {
            if (!doc.data().is_read) {
                batch.update(doc.ref, { is_read: true });
            }
        });
        await batch.commit();

        res.json(messages);
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// Send a manual reply
app.post('/api/v1/admin/whatsapp/send-reply', async (req: Request, res: Response) => {
    try {
        const { phone, message } = req.body;
        if (!phone || !message) return res.status(400).json({ error: 'Phone and message are required' });

        const response = await sendWhatsAppMessage(phone, message);
        if (!response) throw new Error('WhatsApp is disabled');

        const logData = {
            recipient_phone: WhatsAppService.formatNumber(phone),
            body: message,
            direction: 'outbound',
            message_id: response?.messages?.[0]?.id,
            status: 'sent',
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            is_bot_reply: false
        };

        await db.collection('whatsapp_logs').add(logData);
        res.json({ success: true, data: response.data });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// Lead CRM API
app.get('/api/v1/admin/whatsapp/leads', async (req: Request, res: Response) => {
    try {
        const snapshot = await db.collection('whatsapp_leads').orderBy('updated_at', 'desc').get();
        res.json(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// Bot Rules API
app.get('/api/v1/admin/whatsapp/bot-rules', async (req: Request, res: Response) => {
    try {
        const snapshot = await db.collection('whatsapp_bot_rules').get();
        res.json(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/v1/admin/whatsapp/bot-rules', async (req: Request, res: Response) => {
    try {
        const rule = {
            ...req.body,
            created_at: admin.firestore.FieldValue.serverTimestamp()
        };
        const docRef = await db.collection('whatsapp_bot_rules').add(rule);
        res.json({ id: docRef.id, ...rule });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

app.delete('/api/v1/admin/whatsapp/bot-rules/:id', async (req: Request, res: Response) => {
    try {
        await db.collection('whatsapp_bot_rules').doc(req.params.id as string).delete();
        res.json({ success: true });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// --- WhatsApp Promotions & Campaigns ---

// Import contacts from Excel/CSV
app.post('/api/v1/admin/promotions/import', upload.single('file'), async (req: Request, res: Response) => {
    try {
        if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
        
        let contacts: any[] = [];
        const buffer = req.file.buffer;

        if (req.file.originalname.endsWith('.xlsx') || req.file.originalname.endsWith('.xls')) {
            const workbook = xlsx.read(buffer, { type: 'buffer' });
            const sheet = workbook.Sheets[workbook.SheetNames[0]];
            contacts = xlsx.utils.sheet_to_json(sheet);
        } else {
            const results: any[] = [];
            const stream = Readable.from(buffer.toString());
            await new Promise((resolve, reject) => {
                stream.pipe(csv())
                    .on('data', (data) => results.push(data))
                    .on('end', () => { contacts = results; resolve(true); })
                    .on('error', reject);
            });
        }

        const tag = req.body.tag || 'Imported';
        const batch = db.batch();
        let importedCount = 0;

        for (const item of contacts) {
            const rawPhone = String(item.Phone || item.phone || '').replace(/\D/g, '');
            if (!rawPhone) continue;

            const phone = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone;
            const contactId = phone;
            const contactRef = db.collection('whatsapp_contacts').doc(contactId);

            batch.set(contactRef, {
                name: item.Name || item.name || 'Unknown',
                phone: phone,
                email: item.Email || item.email || '',
                city: item.City || item.city || '',
                tag: tag,
                updatedAt: admin.firestore.FieldValue.serverTimestamp()
            }, { merge: true });

            importedCount++;
            if (importedCount % 400 === 0) await batch.commit(); 
        }

        await batch.commit();
        res.json({ success: true, count: importedCount });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// Get all contacts
app.get('/api/v1/admin/promotions/contacts', async (req: Request, res: Response) => {
    try {
        const { tag } = req.query;
        let query: any = db.collection('whatsapp_contacts');
        if (tag && typeof tag === 'string') query = query.where('tag', '==', tag);
        
        const snapshot = await query.get();
        const contacts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        res.json(contacts);
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// Get global promotion stats
app.get('/api/v1/admin/promotions/stats', async (req: Request, res: Response) => {
    try {
        const [contactsSnap, campaignsSnap] = await Promise.all([
            db.collection('whatsapp_contacts').count().get(),
            db.collection('whatsapp_campaigns').get()
        ]);

        const totalContacts = contactsSnap.data().count;
        const campaigns = campaignsSnap.docs.map(doc => doc.data());
        const totalCampaigns = campaigns.length;
        
        let totalSent = 0;
        let totalRead = 0;
        let totalDelivered = 0;

        campaigns.forEach(c => {
            const stats = c.stats || {};
            totalSent += stats.sent || c.sentCount || 0;
            totalRead += stats.read || 0;
            totalDelivered += stats.delivered || 0;
        });

        res.json({
            totalContacts,
            totalCampaigns,
            totalSent,
            totalRead,
            totalDelivered,
            efficiency: totalSent > 0 ? Math.round((totalRead / totalSent) * 100) : 0
        });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// Add single contact
app.post('/api/v1/admin/promotions/contacts', async (req: Request, res: Response) => {
    try {
        const { name, phone, email, city, tag } = req.body;
        if (!phone) return res.status(400).json({ error: 'Phone is required' });

        const normalizedPhone = WhatsAppService.formatNumber(phone);
        const contactRef = db.collection('whatsapp_contacts').doc(normalizedPhone);

        await contactRef.set({
            name: name || 'Traveler',
            phone: normalizedPhone,
            email: email || '',
            city: city || 'Unknown',
            tag: tag || 'Manual',
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
            createdAt: admin.firestore.FieldValue.serverTimestamp()
        }, { merge: true });

        res.json({ success: true, id: normalizedPhone });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// --- NEW SIMPLIFIED WHATSAPP MARKETING ---

/* 
// Single Send
app.post('/api/v1/admin/whatsapp/send', async (req: Request, res: Response) => {
    try {
        const { phone, name } = req.body;
        if (!phone || !name) return res.status(400).json({ error: 'Phone and Name are required' });
        
        const response = await WhatsAppService.sendTemplateMessage(phone, name);
        res.json({ success: true, response });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});
*/

/* 
// Bulk Broadcast
app.post('/api/v1/admin/whatsapp/broadcast', async (req: Request, res: Response) => {
    try {
        const { contacts, templateId } = req.body; // Array of { name, phone }, templateId optional
        if (!Array.isArray(contacts) || contacts.length === 0) {
            return res.status(400).json({ error: 'Contacts array is required' });
        }
        const campaignId = `broadcast_${Date.now()}`;
        const campaignName = req.body.campaignName || 'Bulk Broadcast';
        
        // Start background process (Simple Queue)
        processBroadcast(campaignId, campaignName, contacts, templateId);

        res.json({ success: true, campaignId, message: 'Broadcast started in background' });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});
*/

/* 
// QR Code Link Generator
app.get('/api/v1/admin/whatsapp/qr', async (req: Request, res: Response) => {
    try {
        const phone = (process.env.WHATSAPP_PHONE_NUMBER || '919219999214').replace(/\D/g, '');
        const source = (req.query.source as string || 'B2C').toUpperCase();
        
        let message = '';
        switch(source) {
            case 'AGENTS':
                message = 'Hi Idea Holiday 👋\nI am a travel agent. Please share B2B rates and login details.';
                break;
            case 'INSTAGRAM':
                message = 'Hi 👋\nI saw your Instagram. Please share best holiday deals.';
                break;
            case 'WEBSITES':
                message = 'Hi Idea Holiday 👋\nI want a holiday package.\nDestination:\nTravel Date:\nNo. of People:';
                break;
            case 'B2C':
            default:
                message = 'Hi 👋\nSend me best holiday deals and offers.';
                break;
        }

        const text = encodeURIComponent(message);
        const qrLink = `https://wa.me/${phone}?text=${text}`;
        res.json({ success: true, qrLink });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});
*/

// Click Tracking Route
app.get('/track', async (req: Request, res: Response) => {
    try {
        const { lead_id, url } = req.query;
        if (!lead_id || !url) {
            return res.status(400).send('Missing lead_id or url');
        }

        // Log click
        await db.collection('click_logs').add({
            lead_id,
            url,
            clicked_at: admin.firestore.FieldValue.serverTimestamp()
        });

        // Redirect
        res.redirect(url as string);
    } catch (error) {
        console.error('Track error:', error);
        res.status(500).send('Internal Server Error');
    }
});

// Mark Lead as Converted
app.post('/api/v1/admin/whatsapp/mark-converted', async (req: Request, res: Response) => {
    try {
        const { phone } = req.body;
        if (!phone) return res.status(400).json({ error: 'Phone is required' });

        const batch = db.batch();
        const contactRef = db.collection('whatsapp_contacts').doc(phone);
        const qrLeadRef = db.collection('qr_leads').doc(phone);

        batch.update(contactRef, { status: 'converted', updatedAt: admin.firestore.FieldValue.serverTimestamp() });
        batch.update(qrLeadRef, { status: 'converted', updatedAt: admin.firestore.FieldValue.serverTimestamp() });

        await batch.commit();
        res.json({ success: true, message: 'Status updated to converted' });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// Resend Template Message
app.post('/api/v1/admin/whatsapp/resend', async (req: Request, res: Response) => {
    try {
        const { phone, templateName, name } = req.body;
        if (!phone || !templateName) return res.status(400).json({ error: 'Phone and templateName are required' });

        const activeApiVersion = WHATSAPP_API_VERSION || 'v18.0';
        const endpoint = `${WHATSAPP_BASE_URL}/${activeApiVersion}/${WHATSAPP_PHONE_NUMBER_ID}/messages`;

        const response = await axios.post(
            endpoint,
            {
                messaging_product: 'whatsapp',
                recipient_type: 'individual',
                to: phone,
                type: 'template',
                template: {
                    name: templateName,
                    language: { code: 'en' },
                    components: [
                        {
                            type: 'body',
                            parameters: [
                                { type: 'text', text: name || 'Traveler' }
                            ]
                        }
                    ]
                }
            },
            {
                headers: {
                    Authorization: `Bearer ${WHATSAPP_ACCESS_TOKEN}`,
                    'Content-Type': 'application/json'
                }
            }
        );

        // Update activity
        await db.collection('whatsapp_contacts').doc(phone).update({
            last_activity_at: admin.firestore.FieldValue.serverTimestamp()
        });

        res.json({ success: true, data: response.data });
    } catch (error: any) {
        console.error('Resend error:', error.response?.data || error.message);
        res.status(500).json({ error: error.message });
    }
});

// Dashboard Stats
app.get('/api/v1/admin/whatsapp/stats', async (req: Request, res: Response) => {
    try {
        const snap = await db.collection('qr_leads').get();
        const docs = snap.docs.map(doc => doc.data());

        const stats = {
            total: docs.length,
            new: docs.filter(d => !d.status || d.status === 'new' || d.status === 'in_drip').length,
            replied: docs.filter(d => d.status === 'replied').length,
            converted: docs.filter(d => d.status === 'converted').length
        };

        res.json({ success: true, stats });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

/* 
// Simplified Campaign History
app.get('/api/v1/admin/whatsapp/promotions', async (req: Request, res: Response) => {
    try {
        const snap = await db.collection('whatsapp_campaigns').orderBy('createdAt', 'desc').get();
        const docs = snap.docs.map(doc => doc.data());
        res.json({ success: true, data: docs });
    } catch (error: any) {
        res.status(500).json({ success: false, error: error.message });
    }
});
*/

app.get('/api/v1/admin/whatsapp/debug-leads', async (req: Request, res: Response) => {
    try {
        const snapshot = await db.collection('qr_leads').orderBy('timestamp', 'desc').limit(10).get();
        const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        res.json({ success: true, count: docs.length, data: docs });
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * Task 3 & 8: Background Broadcast Processor with Rate Limiting
 */
async function processBroadcast(campaignId: string, name: string, contacts: any[], templateId?: string) {
    console.log(`[Broadcast] Starting campaign ${campaignId} (${name}) for ${contacts.length} contacts`);
    
    let sentCount = 0;
    let failedCount = 0;

    await db.collection('whatsapp_campaigns').doc(campaignId).set({
        id: campaignId,
        name: name || 'Unnamed Campaign',
        status: 'processing',
        totalContacts: contacts.length,
        sentCount: 0,
        deliveredCount: 0,
        readCount: 0,
        failedCount: 0,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    for (let i = 0; i < contacts.length; i++) {
        const contact = contacts[i];
        try {
            console.log(`[Broadcast] Sending to ${contact.name} (${contact.phone})...`);
            
            // Task: Save/Update contact in master list for resend
            await db.collection('whatsapp_contacts').doc(contact.phone).set({
                name: contact.name,
                phone: contact.phone,
                last_active_at: admin.firestore.FieldValue.serverTimestamp(),
                updatedAt: admin.firestore.FieldValue.serverTimestamp(),
                source: 'Broadcast Upload'
            }, { merge: true });

            await WhatsAppService.sendTemplateMessage(contact.phone, contact.name, templateId, campaignId);
            sentCount++;
        } catch (err: any) {
            console.error(`[Broadcast] Fail for ${contact.phone}:`, err.message);
            failedCount++;
        }

        // Update progress in DB
        await db.collection('whatsapp_campaigns').doc(campaignId).update({
            sentCount,
            failedCount,
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
        });

        // Task 8: Rate Limit (2-5 seconds delay)
        if (i < contacts.length - 1) {
            const delay = Math.floor(Math.random() * 3000) + 2000;
            await new Promise(resolve => setTimeout(resolve, delay));
        }
    }

    await db.collection('whatsapp_campaigns').doc(campaignId).update({
        status: 'completed',
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
}

/**
 * Task 4: Retry Failed Messages Logic
 */
app.post('/api/v1/admin/whatsapp/retry-failed', async (req: Request, res: Response) => {
    try {
        const { campaignId } = req.body;
        if (!campaignId) return res.status(400).json({ error: 'Campaign ID is required' });

        const failedDocs = await db.collection('whatsapp_messages')
            .where('campaignId', '==', campaignId)
            .where('status', '==', 'failed')
            .get();

        if (failedDocs.empty) {
            return res.json({ success: true, message: 'No failed messages found to retry.' });
        }

        const toRetry = failedDocs.docs.map(doc => ({
            name: doc.data().name,
            phone: doc.data().phone
        }));

        const newCampaignId = `retry_${campaignId}_${Date.now()}`;
        processBroadcast(newCampaignId, `Retry - ${campaignId}`, toRetry);

        res.json({ success: true, newCampaignId, count: toRetry.length });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// Removed legacy processCampaign

app.get('/api/v1/webhooks/whatsapp', (req: Request, res: Response) => {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];

    if (mode === 'subscribe' && token === WHATSAPP_WEBHOOK_VERIFY_TOKEN) {
        console.log('[WhatsApp Webhook] Verification successful');
        res.status(200).send(challenge);
    } else {
        res.sendStatus(403);
    }
});

/**
 * Task 4: Source Detection Function
 */
function detectSource(text: string): string {
    if (!text) return "QR";
    if (text.includes("(Agents)")) return "Agents";
    if (text.includes("(Website)")) return "Website";
    if (text.includes("(Instagram)")) return "Instagram";
    if (text.includes("(B2C)")) return "B2C";
    return "QR";
}

app.post('/api/v1/webhooks/whatsapp', async (req: Request, res: Response) => {
    console.log("Webhook triggered");
    try {
        // Task 1: Safe Payload Parsing
        const entry = req.body.entry?.[0];
        const change = entry?.changes?.[0];
        const value = change?.value;
        const message = value?.messages?.[0];
        const contact = value?.contacts?.[0];

        if (!message) {
            return res.sendStatus(200);
        }

        // Task 2: Extract Required Fields
        const phone = message.from;
        const text = message.text?.body || "No message";
        const name = contact?.profile?.name || "Unknown User";
        const source = detectSource(text);

        console.log("Saving lead:", phone);
        console.log("Source detected:", source);

        // Task 3: Save Lead First (CRITICAL)
        const contactRef = db.collection("contacts").doc(phone);
        const contactDoc = await contactRef.get();
        const existing = contactDoc.exists ? contactDoc.data() : null;

        await contactRef.set({
            phone: phone,
            name: name,
            last_message: text,
            source: source,
            last_activity_at: admin.firestore.FieldValue.serverTimestamp(),
            created_at: existing?.created_at || admin.firestore.FieldValue.serverTimestamp()
        }, { merge: true });

        console.log("Lead saved successfully");

        // Task 5: QR Leads Collection (Safe Upsert)
        const qrLeadRef = db.collection('qr_leads').doc(phone);
        const qrLeadDoc = await qrLeadRef.get();
        if (!qrLeadDoc.exists) {
            await qrLeadRef.set({
                phone: phone,
                name: name,
                source: source,
                first_seen_at: admin.firestore.FieldValue.serverTimestamp(),
                last_message: text
            });
        } else {
            await qrLeadRef.update({
                last_message: text
            });
        }

        // Legacy compatibility (whatsapp_contacts)
        await db.collection('whatsapp_contacts').doc(phone).set({
            name: name,
            phone: phone,
            lastMessage: text,
            lastStatus: 'received',
            status: 'replied',
            source: existing ? undefined : source,
            last_activity_at: admin.firestore.FieldValue.serverTimestamp(),
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
        }, { merge: true });

        // Status Updates
        if (value?.statuses?.[0]) {
            const statusObj = value.statuses[0];
            await db.collection('whatsapp_messages').doc(statusObj.id).set({
                status: statusObj.status,
                errorCode: statusObj.errors?.[0]?.code || null,
                updatedAt: admin.firestore.FieldValue.serverTimestamp()
            }, { merge: true });
        }

        // Task 5: Drip / Reply Logic (AFTER SAVE)
        try {
            const dripAssignmentRef = db.collection('drip_assignments').doc(phone);
            const dripDoc = await dripAssignmentRef.get();
            if (dripDoc.exists && dripDoc.data()?.status === 'active') {
                await dripAssignmentRef.update({ 
                    status: 'stopped', 
                    stopReason: 'user_reply',
                    updatedAt: admin.firestore.FieldValue.serverTimestamp() 
                });
            }
        } catch (dripErr) {}

        // Auto-assign Drip to NEW contacts
        if (!existing) {
            try {
                const defaultDripId = 'welcome_drip'; 
                let campaignDoc = await db.collection('drip_campaigns').doc(defaultDripId).get();
                if (campaignDoc.exists) {
                    await db.collection('drip_assignments').doc(phone).set({
                        phone: phone,
                        name: name,
                        campaignId: defaultDripId,
                        currentStepIndex: 0,
                        startDate: admin.firestore.FieldValue.serverTimestamp(),
                        status: 'active',
                        createdAt: admin.firestore.FieldValue.serverTimestamp(),
                        updatedAt: admin.firestore.FieldValue.serverTimestamp()
                    });
                    await contactRef.update({ status: 'in_drip' });
                }
            } catch (err) {}
        }

        // 5. Handle opt-out (STOP keyword)
        if (text.trim().toUpperCase() === 'STOP') {
            await db.collection('whatsapp_contacts').doc(phone).set({
                isUnsubscribed: true,
                unsubscribedAt: admin.firestore.FieldValue.serverTimestamp()
            }, { merge: true });
            
            await sendWhatsAppMessage(phone, "You have been unsubscribed from our messages. Reply START to subscribe again.");
        } else if (text.trim().toUpperCase() === 'START') {
            await db.collection('whatsapp_contacts').doc(phone).set({
                isUnsubscribed: false,
                unsubscribedAt: null
            }, { merge: true });
            
            await sendWhatsAppMessage(phone, "Welcome back! You have been re-subscribed to our messages.");
        }

    } catch (error: any) {
        console.error("Webhook error:", error.message);
    }

    return res.sendStatus(200);
});


function formatToTboDateTime(dateValue?: string | null): string | null {
    if (!dateValue) return null;
    
    // If it's already in the correct format (YYYY-MM-DDTHH:mm:ss), return it
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(dateValue)) return dateValue;

    // Handle DD-MM-YYYY format
    if (/^\d{2}-\d{2}-\d{4}$/.test(dateValue)) {
        const [d, m, y] = dateValue.split('-');
        return `${y}-${m}-${d}T00:00:00`;
    }

    // Handle YYYY-MM-DD format
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
        return `${dateValue}T00:00:00`;
    }

    // Handle Date object or ISO string (YYYY-MM-DDTHH:mm:ss.sssZ)
    try {
        const date = new Date(dateValue);
        if (!isNaN(date.getTime())) {
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');
            const hours = String(date.getHours()).padStart(2, '0');
            const mins = String(date.getMinutes()).padStart(2, '0');
            const secs = String(date.getSeconds()).padStart(2, '0');
            return `${year}-${month}-${day}T${hours}:${mins}:${secs}`;
        }
    } catch (e) {
        console.warn(`[formatToTboDateTime] Error parsing date: ${dateValue}`, e);
    }

    return dateValue; // Return as is if all attempts fail
}

function formatTboHotelDate(dateValue?: string | null): string | null {
    if (!dateValue) return null;
    const date = new Date(dateValue);
    if (isNaN(date.getTime())) return dateValue;
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
}

function safeJsonParse<T = any>(value: any): T | null {
    if (!value) return null;
    if (typeof value === 'object') return value as T;
    if (typeof value !== 'string') return null;
    try {
        return JSON.parse(value) as T;
    } catch {
        return null;
    }
}

function cloneJson<T = any>(value: T): T {
    return JSON.parse(JSON.stringify(value ?? null));
}

function getHotelSearchContext(searchData: any) {
    const parsedResponse = safeJsonParse(searchData?.response);
    const traceId =
        searchData?.traceId ||
        parsedResponse?.HotelSearchResult?.TraceId ||
        parsedResponse?.TraceId ||
        '';

    return {
        traceId,
        parsedResponse,
        checkIn: searchData?.checkIn || searchData?.checkInDate || null,
        checkOut: searchData?.checkOut || searchData?.checkOutDate || null,
        hotels: Array.isArray(searchData?.hotels) ? searchData.hotels : []
    };
}

function mapCabinToTbo(cabin: string): string {
    const normalizedCabin = (cabin || 'ECONOMY').toString().trim().toUpperCase();
    if (/^[1-6]$/.test(normalizedCabin)) return normalizedCabin;

    switch (normalizedCabin) {
        case 'ALL':
            return '1';
        case 'ECONOMY':
            return '2';
        case 'PREMIUM_ECONOMY':
            return '3';
        case 'BUSINESS':
            return '4';
        case 'PREMIUM_BUSINESS':
            return '5';
        case 'FIRST':
            return '6';
        default:
            return '2';
    }
}

function mapJourneyTypeToTbo(tripType: string): string {
    const normalizedTripType = (tripType || 'ONEWAY').toString().trim().toUpperCase();
    if (['2', 'ROUNDTRIP', 'ROUND_TRIP', 'RETURN'].includes(normalizedTripType)) {
        return '2';
    }
    if (['3', 'MULTICITY', 'MULTI_CITY'].includes(normalizedTripType)) {
        return '3';
    }
    return '1';
}

function buildTboFlightSearchRequest(payload: {
    departureCity: string;
    arrivalCity: string;
    departureDate: string;
    returnDate?: string | null;
    adults: number;
    children: number;
    infants: number;
    cabin: string;
    tripType: string;
}) {
    const journeyType = mapJourneyTypeToTbo(payload.tripType);
    const cabinClass = mapCabinToTbo(payload.cabin);
    const outboundDateTime = formatToTboDateTime(payload.departureDate) || '';

    const segments = [
        {
            Origin: payload.departureCity.toUpperCase(),
            Destination: payload.arrivalCity.toUpperCase(),
            FlightCabinClass: cabinClass,
            PreferredDepartureTime: outboundDateTime,
            PreferredArrivalTime: outboundDateTime
        }
    ];

    const inboundDateTime = formatToTboDateTime(payload.returnDate);
    if (journeyType === '2' && inboundDateTime) {
        segments.push({
            Origin: payload.arrivalCity.toUpperCase(),
            Destination: payload.departureCity.toUpperCase(),
            FlightCabinClass: cabinClass,
            PreferredDepartureTime: inboundDateTime,
            PreferredArrivalTime: inboundDateTime
        });
    }

    return {
        AdultCount: Math.max(1, Number(payload.adults) || 1),
        ChildCount: Math.max(0, Number(payload.children) || 0),
        InfantCount: Math.max(0, Number(payload.infants) || 0),
        DirectFlight: "false",
        OneStopFlight: "false",
        JourneyType: journeyType === '2' ? 2 : (journeyType === '3' ? 3 : 1),
        PreferredAirlines: null,
        Segments: segments,
        Sources: null
    };
}

// --- TBO Flight API Routes ---
app.post('/api/v1/flights/search', async (req: Request, res: Response) => {
    try {
        const {
            departureCity,
            arrivalCity,
            departureDate,
            returnDate,
            adults = 1,
            children = 0,
            infants = 0,
            cabin = 'ECONOMY',
            agentId,
            tripType = 'ONEWAY'
        } = req.body;

        if (!departureCity || !arrivalCity || !departureDate || !agentId) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        const tboRequest = buildTboFlightSearchRequest({
            departureCity,
            arrivalCity,
            departureDate,
            returnDate: returnDate || null,
            adults,
            children,
            infants,
            cabin,
            tripType
        });

        const response = await axios.post(
            `${GATEWAY_URL}/searchFlights`,
            tboRequest,
            {
                headers: {
                    'Content-Type': 'application/json',
                    'X-API-KEY': GATEWAY_API_KEY
                },
                timeout: 60000
            }
        );

        const traceId = response.data.Response?.TraceId;
        const searchId = `FLIGHT_SEARCH_${Date.now()}`;
        try {
            const stringifiedResponse = JSON.stringify(response.data);
            const isTooLarge = stringifiedResponse.length > 500000; // 500KB safety limit
            
            await db.collection('flight_searches').doc(searchId).set({
                searchId,
                agentId,
                traceId: traceId || null,
                appRequest: {
                    departureCity,
                    arrivalCity,
                    departureDate,
                    returnDate: returnDate || null,
                    adults,
                    children,
                    infants,
                    cabin,
                    tripType
                },
                tboRequest,
                request: JSON.stringify({ ...tboRequest, DepartureDate: departureDate }),
                response: isTooLarge ? JSON.stringify({ message: "Response truncated due to size", traceId }) : stringifiedResponse,
                createdAt: new Date().toISOString(),
                expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
            });

            // Unified Log
            await logBookingTransaction({
                agentId,
                type: 'FLIGHT',
                action: 'SEARCH',
                request: { ...tboRequest, DepartureDate: departureDate },
                response: response.data,
                traceId,
                status: 'SUCCESS'
            });
        } catch (dbError) {
            console.error('Firestore log error (Flight Search):', dbError);
        }
        console.log('--- FLIGHT SEARCH ROUTE ACTIVE ---');

        const flightResults = response.data.Response?.Results || [];

        res.json({
            searchId,
            traceId,
            status: 'SUCCESS',
            flights: flightResults,
            filters: extractFilters(flightResults),
            message: `Found ${flightResults.length} journey legs`
        });
    } catch (error: any) {
        const upstreamStatus = error.response?.status;
        const upstreamData = error.response?.data;
        const upstreamCode = upstreamData?.Error?.ErrorCode || upstreamData?.code || upstreamStatus || 'UNKNOWN_UPSTREAM_ERROR';
        const upstreamMessage =
            upstreamData?.Error?.ErrorMessage ||
            upstreamData?.message ||
            upstreamData?.error ||
            error.message;

        const statusCode = upstreamStatus && upstreamStatus >= 400 && upstreamStatus < 500 ? upstreamStatus : 500;

        // 🎯 FIXED: Detailed error for API Key mismatch
        if (upstreamStatus === 401) {
            console.error('[FlightSearch] Unauthorized error from gateway. Check GATEWAY_API_KEY.');
            return res.status(401).json({ 
                error: 'Unauthorized: Gateway rejected X-API-KEY. New key may be required.',
                message: upstreamMessage,
                details: upstreamData
            });
        }

        console.error('Flight search error:', {
            message: error.message,
            upstreamStatus,
            upstreamCode,
            upstreamMessage
        });

        res.status(statusCode).json({
            error: 'Failed to search flights',
            code: upstreamCode,
            message: upstreamMessage,
            details: upstreamData || error.message
        });

        // Error Log
        logBookingTransaction({
            agentId: req.body.agentId || 'UNKNOWN',
            type: 'FLIGHT',
            action: 'SEARCH_ERROR',
            request: req.body,
            response: upstreamData,
            error: { status: upstreamStatus, code: upstreamCode, message: upstreamMessage },
            status: 'ERROR'
        });
    }
});

app.post('/api/v1/flights/quote', async (req: Request, res: Response) => {
    try {
        const { searchId, selectedFlightId, adults, children, infants, agentId } = req.body;
        const searchDoc = await db.collection('flight_searches').doc(searchId).get();
        if (!searchDoc.exists) {
            return res.status(404).json({ error: 'Search session expired' });
        }

        const searchData = searchDoc.data() || {};
        const parsedSearchResponse = safeJsonParse(searchData.response);
        const traceId = searchData.traceId || parsedSearchResponse?.Response?.TraceId || parsedSearchResponse?.TraceId;
        if (!traceId) {
            return res.status(400).json({ error: 'Missing traceId for fare quote. Please search flights again.' });
        }

        if (selectedFlightId === undefined || selectedFlightId === null || selectedFlightId === '') {
            return res.status(400).json({ error: 'Missing selectedFlightId' });
        }

        const tboRequest = {
            TraceId: traceId,
            ResultIndex: selectedFlightId
        };

        const response = await axios.post(
            `${GATEWAY_URL}/fareQuote`,
            tboRequest,
            {
                headers: {
                    'Content-Type': 'application/json',
                    'X-API-KEY': GATEWAY_API_KEY
                }
            }
        );

        const tboDataResponse = response.data?.Response || response.data;
        const quoteResult = tboDataResponse?.Results;
        const newTraceId = tboDataResponse?.TraceId || traceId; // TBO may return a fresh TraceId here
        
        const fare = quoteResult?.Fare || tboDataResponse?.Price || {};
        const fareRules = tboDataResponse?.FareRules || [];
        const basePrice = fare.BaseFare ?? fare.BasePrice ?? 0;
        const taxes = fare.Tax ?? fare.Taxes ?? 0;
        const totalPrice = fare.PublishedFare ?? fare.PublishedPrice ?? fare.OfferedFare ?? 0;

        console.log(`[FlightQuote] Quote generated. SearchTraceId: ${traceId}, TBOreturnedTraceId: ${newTraceId}`);

        const quoteId = `FLIGHT_QUOTE_${Date.now()}`;
        try {
            // Save minimal essential data to avoid Firestore depth/entity limits
            await db.collection('flight_quotes').doc(quoteId).set({
                quoteId,
                searchId,
                agentId,
                selectedFlightId,
                traceId: newTraceId, // USE THE UPDATED TRACEID
                originalSearchTraceId: traceId,
                publishedFare: totalPrice,
                baseFare: basePrice,
                tax: taxes,
                fullFare: fare, // STORE FULL FARE OBJECT
                validUntil: new Date(Date.now() + 30 * 60 * 1000),
                createdAt: new Date().toISOString()
            });

            // Unified Log
            await logBookingTransaction({
                agentId,
                type: 'FLIGHT',
                action: 'QUOTE',
                request: tboRequest,
                response: response.data,
                traceId: newTraceId,
                status: 'SUCCESS'
            });


            res.json({
                quoteId,
                status: 'SUCCESS',
                priceBreakdown: {
                    basePrice,
                    taxes,
                    totalPrice,
                    currency: 'INR'
                },
                fareRules,
                validUntil: new Date(Date.now() + 30 * 60 * 1000).toISOString()
            });
        } catch (dbError) {
            console.error('Firestore log error (Flight Quote):', dbError);
            return res.status(500).json({ status: 'ERROR', error: 'Database synchronization failed. Please refresh your search.' });
        }
    } catch (error: any) {
        const upstreamStatus = error.response?.status;
        const upstreamData = error.response?.data;
        const upstreamCode = upstreamData?.Error?.ErrorCode || upstreamData?.code || upstreamStatus || 'UNKNOWN_UPSTREAM_ERROR';
        const upstreamMessage =
            upstreamData?.Error?.ErrorMessage ||
            upstreamData?.message ||
            upstreamData?.error ||
            error.message;

        const statusCode = upstreamStatus && upstreamStatus >= 400 && upstreamStatus < 500 ? upstreamStatus : 500;

        console.error('Flight quote error:', {
            message: error.message,
            upstreamStatus,
            upstreamCode,
            upstreamMessage
        });

        res.status(statusCode).json({
            error: 'Failed to generate quote',
            code: upstreamCode,
            message: upstreamMessage,
            details: upstreamData || error.message
        });

        // Error Log
        logBookingTransaction({
            agentId: req.body.agentId || 'UNKNOWN',
            type: 'FLIGHT',
            action: 'QUOTE_ERROR',
            request: req.body,
            response: upstreamData,
            error: { status: upstreamStatus, code: upstreamCode, message: upstreamMessage },
            status: 'ERROR'
        });
    }
});

app.post('/api/v1/flights/ssr', async (req: Request, res: Response) => {
    try {
        const { searchId, selectedFlightId } = req.body;
        const searchDoc = await db.collection('flight_searches').doc(searchId).get();
        if (!searchDoc.exists) return res.status(404).json({ error: 'Search session expired' });

        const searchData = searchDoc.data();
        const traceId = searchData?.traceId || searchData?.response?.Response?.TraceId;

        const response = await axios.post(
            `${GATEWAY_URL}/ssr`,
            { TraceId: traceId, ResultIndex: selectedFlightId },
            { headers: { 'Content-Type': 'application/json', 'X-API-KEY': GATEWAY_API_KEY } }
        );

        res.json({ status: 'SUCCESS', ssr: response.data?.Response || {} });
    } catch (error: any) {
        res.status(500).json({ error: 'Failed to fetch SSR data', details: error.message });
    }
});

app.post('/api/v1/flights/book', async (req: Request, res: Response) => {
    try {
        const { quoteId, passengers, contactPhone, contactEmail, agentId, guestName } = req.body;
        const quoteDoc = await db.collection('flight_quotes').doc(quoteId).get();
        if (!quoteDoc.exists) {
            return res.status(404).json({ error: 'Quote not found or expired' });
        }
        const quoteData = quoteDoc.data();
        const traceId = quoteData?.traceId; 
        const fullFare = quoteData?.fullFare || {};

        console.log(`[FlightBook] Attempting TBO booking. TraceId: ${traceId}, QuoteId: ${quoteId}, Agent: ${agentId}`);

        // Validate passengers
        const validationErrors = validateAllPassengers(passengers);
        if (validationErrors.length > 0) {
            console.error('[FlightBook] Validation failed:', JSON.stringify(validationErrors, null, 2));
            return res.status(400).json({ 
                error: 'Invalid passenger data', 
                details: validationErrors 
            });
        }

        const paxCount = passengers.length;
        // If we don't have a sophisticated breakdown, we divide the total fare components by number of passengers
        const perPaxBaseFare = (quoteData?.baseFare || fullFare.BaseFare || 0) / paxCount;
        const perPaxTax = (quoteData?.tax || fullFare.Tax || 0) / paxCount;
        const perPaxPublishedFare = (quoteData?.publishedFare || fullFare.PublishedFare || 0) / paxCount;

        // Sanitize and map to TBO format (Architect v3 + Deep Debug v4)
        const tboPassengers = passengers.map(sanitizePassenger).map((p: any, idx: number) => {
            const rawType = (passengers[idx].passengerType || passengers[idx].type || 'ADULT').toUpperCase();
            // TBO PaxType: 0=Adult, 1=Child, 2=Infant
            const paxTypeNum = rawType === 'INFANT' ? 2 : rawType === 'CHILD' ? 1 : 0;
            // Gender: sanitizePassenger returns 'M'/'F'
            const genderNum = (p.gender === 'M') ? 1 : 2;
            

            return {
                Title: p.title,
                FirstName: p.firstName,
                LastName: p.lastName,
                PaxType: paxTypeNum,
                DateOfBirth: formatToTboDateTime(p.dateOfBirth) || '1990-01-01T00:00:00',
                Gender: genderNum,
                IsLeadPax: idx === 0,
                // MANDATORY FARE OBJECT PER PASSENGER
                Fare: {
                    BaseFare: perPaxBaseFare,
                    Tax: perPaxTax,
                    PublishedFare: perPaxPublishedFare,
                    Currency: fullFare.Currency || 'INR'
                },
                PassportNo: p.passportNumber || '',
                PassportExpiry: formatToTboDateTime(p.passportExpiry) || '2035-01-01T00:00:00',
                Nationality: p.nationality || 'IN',
                CountryCode: p.countryCode || 'IN',
                AddressLine1: p.addressLine1 || 'Sector 15 Noida',
                City: p.city || 'Noida',
                ContactNo: p.contactNo || contactPhone,
                Email: p.email || contactEmail,
                Issuer: p.nationality || 'IN'
            };
        });

        // TBO AirBook payload — Passengers must be FLAT at root, NOT inside BookingDetails
        const tboBookPayload = {
            ResultIndex: quoteData?.selectedFlightId,
            TraceId: traceId,
            Passengers: tboPassengers
        };

        console.log('[FlightBook] TBO Request Payload:', JSON.stringify(tboBookPayload, null, 2));

        let response = await axios.post(
            `${GATEWAY_URL}/bookFlight`,
            tboBookPayload,
            { headers: { 'Content-Type': 'application/json', 'X-API-KEY': GATEWAY_API_KEY } }
        );

        console.log('[FlightBook] TBO Response Status:', response.status);
        console.log('[FlightBook] TBO Raw Response:', JSON.stringify(response.data, null, 2));

        let tboData = response.data?.Response || response.data;
        let tboError = tboData?.Error?.ErrorMessage || tboData?.Message || tboData?.error;

        // --- SILENT RETRY FOR EXPIRED TRACEID ---
        if (tboData?.Status !== 1 && (tboError?.toLowerCase().includes('expired') || tboError?.toLowerCase().includes('traceid') || tboError?.toLowerCase().includes('trace'))) {
            console.log(`[FlightBook] TraceId expired. Attempting SILENT REFRESH for Quote: ${quoteId}`);
            
            // Re-run FareQuote to get new TraceId
            try {
                const quoteRef = await axios.post(`${GATEWAY_URL}/fareQuote`, {
                    ResultIndex: quoteData?.selectedFlightId,
                    TraceId: traceId
                }, { headers: { 'X-API-KEY': GATEWAY_API_KEY } });

                const newTraceId = quoteRef.data?.Response?.TraceId || quoteRef.data?.TraceId;
                
                if (newTraceId) {
                    console.log(`[FlightBook] Success! New TraceId: ${newTraceId}. Retrying AirBook...`);
                    tboBookPayload.TraceId = newTraceId;
                    
                    response = await axios.post(
                        `${GATEWAY_URL}/bookFlight`,
                        tboBookPayload,
                        { headers: { 'Content-Type': 'application/json', 'X-API-KEY': GATEWAY_API_KEY } }
                    );
                    tboData = response.data?.Response || response.data;
                    tboError = tboData?.Error?.ErrorMessage || tboData?.Message || tboData?.error;
                }
            } catch (refreshErr: any) {
                console.error('[FlightBook] TraceId refresh failed:', refreshErr.message);
            }
        }
        
        if (tboData?.Status !== 1 && tboError) {
            console.error("TBO Final Booking Error:", tboError);
            return res.status(400).json({ 
                error: `TBO: ${tboError}`,
                suggestRefund: true
            });
        }

        // Handle unexpected non-error empty response
        if (!tboData?.PNR && !tboData?.BookingId) {
            console.error('[FlightBook] No PNR or BookingId in TBO response:', JSON.stringify(tboData));
            return res.status(400).json({
                error: 'TBO: Booking completed but no PNR returned. Please contact support.',
                suggestRefund: false
            });
        }

        const pnr = tboData.PNR || 'N/A';
        const bookingId = tboData.BookingId || tboData.PNR || `BOOKING_${Date.now()}`;
        const bookingRef = `FLT_${agentId}_${Date.now()}`;
        try {
            await db.collection('flight_bookings').doc(bookingId).set({
                bookingId,
                bookingRef,
                agentId,
                quoteId,
                passengers,
                status: 'CONFIRMED',
                pnr: tboData.PNR || 'N/A',
                bookingIdTBO: tboData.BookingId || 'N/A',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            });

            // Unified Log
            await logBookingTransaction({
                agentId,
                type: 'FLIGHT',
                action: 'BOOK',
                request: tboBookPayload,
                response: response.data,
                traceId,
                status: 'SUCCESS'
            });
        } catch (dbError) {
            console.error('Firestore log error (Flight Booking):', dbError);
        }
        res.json({
            status: 'SUCCESS',
            bookingId,
            bookingRef,
            pnr: tboData.PNR || 'N/A',
            message: 'Flight booked successfully.',
            bookingDetails: {
                passengers,
                totalPrice: quoteData?.publishedFare,
                currency: 'INR'
            }
        });
    } catch (error: any) {
        res.status(500).json({ error: 'Booking failed.' });

        // Error Log
        logBookingTransaction({
            agentId: req.body.agentId || 'UNKNOWN',
            type: 'FLIGHT',
            action: 'BOOK_ERROR',
            request: req.body,
            response: error.response?.data,
            error: error.message,
            status: 'ERROR'
        });
    }
});

app.post('/api/v1/flights/ticket', async (req: Request, res: Response) => {
    try {
        const { pnr, bookingId } = req.body;
        const tboRequest = { PNR: pnr, BookingId: bookingId };
        const response = await axios.post(
            `${GATEWAY_URL}/ticketFlight`,
            tboRequest,
            {
                headers: {
                    'Content-Type': 'application/json',
                    'X-API-KEY': GATEWAY_API_KEY
                }
            }
        );

        if (response.data?.Response?.TicketStatus === 1 || response.data?.status === 'SUCCESS') {
            try {
                await db.collection('flight_bookings').doc(bookingId).update({
                    status: 'TICKETED',
                    ticketDetails: response.data,
                    updatedAt: new Date().toISOString()
                });
            } catch (err) {
                console.error("Firestore update failed during ticketing:", err);
            }
        }

        res.json({
            status: 'SUCCESS',
            ticket: response.data
        });
    } catch (error) {
        res.status(500).json({ error: 'Ticketing failed.' });
    }
});

// --- FLIGHT SELECTION & SESSION MANAGEMENT ---

// 1. Save Flight Selection (Before booking)
app.post('/api/v1/flights/selection/save', async (req: Request, res: Response) => {
    try {
        const { agentId, searchId, selectedFlight, pricing, passengers, queryParams } = req.body;
        
        const selectionId = `SEL_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;
        const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString(); // 1 hour expiry

        const selectionDoc = sanitizeFirestoreData({
            id: selectionId,
            agentId,
            searchId,
            // Stringify complex nested objects to prevent Firestore validation errors
            selectedFlight: JSON.stringify(selectedFlight),
            pricing,
            passengers,
            queryParams: JSON.stringify(queryParams),
            status: 'ACTIVE',
            createdAt: new Date().toISOString(),
            expiresAt,
            ttl: Math.floor(new Date(expiresAt).getTime() / 1000)
        });

        await db.collection('flight_selections').doc(selectionId).set(selectionDoc);

        res.json({ success: true, selection: { id: selectionId, expiresAt } });
    } catch (error: any) {
        res.status(500).json({ error: 'Failed to save flight selection', details: error.message });
    }
});

// 2. Get Flight Selection
app.get('/api/v1/flights/selection/:selectionId', async (req: Request, res: Response) => {
    try {
        const { selectionId } = req.params;
        const selectionDoc = await db.collection('flight_selections').doc(selectionId as string).get();

        if (!selectionDoc.exists) {
            return res.status(404).json({ error: 'Selection not found' });
        }

        const selectionData = selectionDoc.data();
        if (!selectionData) return res.status(404).json({ error: 'Selection found but empty' });

        // Parse stringified complex objects back into objects
        const selection: any = { ...selectionData };
        if (typeof selection.selectedFlight === 'string') {
            try { selection.selectedFlight = JSON.parse(selection.selectedFlight); } catch (e) {}
        }
        if (typeof selection.queryParams === 'string') {
            try { selection.queryParams = JSON.parse(selection.queryParams); } catch (e) {}
        }

        const now = new Date();
        const expiry = new Date(selection.expiresAt);

        if (now > expiry) {
            return res.status(410).json({ error: 'Selection expired' });
        }

        res.json({ 
            success: true, 
            selection: {
                ...selection,
                expiresIn: Math.floor((expiry.getTime() - now.getTime()) / 1000)
            } 
        });
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch selection' });
    }
});

// 3. Refresh Search Session
app.post('/api/v1/flights/search/refresh-session', async (req: Request, res: Response) => {
    try {
        const { queryParams, originalFlight } = req.body;
        const tboSearchRequest = queryParams?.Segments ? queryParams : buildTboFlightSearchRequest({
            departureCity: queryParams?.departureCity || queryParams?.origin,
            arrivalCity: queryParams?.arrivalCity || queryParams?.destination,
            departureDate: queryParams?.departureDate,
            returnDate: queryParams?.returnDate || null,
            adults: Number(queryParams?.adults) || 1,
            children: Number(queryParams?.children) || 0,
            infants: Number(queryParams?.infants) || 0,
            cabin: queryParams?.cabin || 'ECONOMY',
            tripType: queryParams?.tripType || 'ONEWAY'
        });

        if (!tboSearchRequest?.Segments?.length) {
            return res.status(400).json({ error: 'Invalid search refresh payload' });
        }
        
        // Re-run search with same parameters to get fresh TraceId
        const response = await axios.post(`${GATEWAY_URL}/searchFlights`, tboSearchRequest, {
            headers: { 'Content-Type': 'application/json', 'X-API-KEY': GATEWAY_API_KEY }
        });

        const tboData = response.data?.Response || response.data;
        if (tboData?.Results?.[0] || response.data?.status === 'SUCCESS') {
            const traceId = tboData.TraceId || response.data?.traceId;
            const results = tboData.Results?.[0] || [];
            
            let newSelectedFlightId = null;
            if (originalFlight) {
                const origSeg = originalFlight.Segments?.[0]?.[0];
                const match = results.find((f: any) => {
                    const firstSeg = f.Segments?.[0]?.[0];
                    return firstSeg?.Airline?.AirlineCode === origSeg?.Airline?.AirlineCode &&
                           firstSeg?.Airline?.FlightNumber === origSeg?.Airline?.FlightNumber &&
                           firstSeg?.Origin?.DepTime === origSeg?.Origin?.DepTime;
                });
                if (match) {
                    newSelectedFlightId = match.ResultIndex;
                }
            }

            const searchId = `SCH_${Date.now()}`;
            await db.collection('flight_searches').doc(searchId).set({
                traceId,
                appRequest: queryParams,
                tboRequest: tboSearchRequest,
                queryParams,
                response: response.data,
                createdAt: new Date().toISOString()
            });

            res.json({ success: true, searchId, traceId, newSelectedFlightId });
        } else {
            res.status(400).json({ error: 'Failed to refresh flight search. No results found.' });
        }
    } catch (error: any) {
        console.error("Session Refresh Error:", error.message);
        res.status(500).json({ error: 'Session refresh failed' });
    }
});

// --- NEW ENHANCED BOOKING FLOW ENDPOINTS ---

// 1. Create Initial Booking (DRAFT)
app.post('/api/v1/flights/booking/create', async (req: Request, res: Response) => {
    try {
        const { agentId, searchId, selectedFlightId, passengers, addOns, queryParams } = req.body;
        
        // Fetch Search Data for TraceId
        const searchDoc = await db.collection('flight_searches').doc(searchId).get();
        if (!searchDoc.exists) return res.status(404).json({ error: 'Search session expired' });
        const searchData = searchDoc.data() || {};
        const traceId = searchData.traceId || searchData.response?.Response?.TraceId;

        // Fetch Agent Info
        let agentDoc = await db.collection('users').doc(agentId).get();
        if (!agentDoc.exists && agentId === 'AGENT_PROD_1') {
            // Auto-create for demo/initial purposes if missing
            await db.collection('users').doc(agentId).set({
                id: agentId,
                name: 'Idea Tour Agent',
                walletBalance: 50000,
                createdAt: new Date().toISOString()
            });
            agentDoc = await db.collection('users').doc(agentId).get();
        }
        if (!agentDoc.exists) return res.status(404).json({ error: 'Agent not found' });
        const agentData = agentDoc.data();

        // 1. Generate Quote (Internal logic from /quote endpoint)
        const tboRequest = { TraceId: traceId, ResultIndex: selectedFlightId };
        const quoteRes = await axios.post(`${GATEWAY_URL}/fareQuote`, tboRequest, {
            headers: { 'Content-Type': 'application/json', 'X-API-KEY': GATEWAY_API_KEY }
        });

        const fare = quoteRes.data?.Response?.Results?.Fare || quoteRes.data?.Price || {};
        const baseFare = fare.BaseFare ?? fare.BasePrice ?? 0;
        const taxes = fare.Tax ?? fare.Taxes ?? 0;
        const netCost = fare.PublishedFare ?? fare.PublishedPrice ?? 0;

        // 2. Calculate Markup/Fees
        const serviceFee = Math.round(netCost * 0.05); // 5% platform fee
        const grandTotal = netCost + serviceFee;

        // 3. Create Booking Document in Firestore
        const bookingId = `BK_FLT_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;
        const bookingRefNo = `TBO_${new Date().toISOString().slice(0, 10).replace(/-/g, '')}_${Math.floor(Math.random() * 1000)}`;

        const bookingDoc = {
            id: bookingId,
            bookingRefNo,
            searchId,
            traceId,
            selectedFlightId,
            passengers,
            pricing: {
                baseFare,
                taxes,
                serviceFee,
                netCost,
                grandTotal,
                currency: 'INR'
            },
            payment: {
                status: 'PENDING',
                method: null
            },
            status: 'DRAFT',
            agentId,
            agentEmail: agentData?.email,
            agentName: agentData?.name,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        await db.collection('flight_bookings').doc(bookingId).set(bookingDoc);

        res.json({ success: true, booking: bookingDoc });
    } catch (error: any) {
        console.error("Booking Creation Error:", error);
        res.status(500).json({ error: error.message || 'Failed to create booking' });
    }
});

// 2. Wallet Payment Processing
app.post('/api/v1/flights/payment/wallet', async (req: Request, res: Response) => {
    try {
        const { agentId, bookingId, amount } = req.body;

        await db.runTransaction(async (transaction) => {
            const agentRef = db.collection('users').doc(agentId);
            const bookingRef = db.collection('flight_bookings').doc(bookingId);
            const walletRef = db.collection('agent_wallets').doc(agentId);

            const agentSnap = await transaction.get(agentRef);
            const bookingSnap = await transaction.get(bookingRef);
            const walletSnap = await transaction.get(walletRef);

            if (!agentSnap.exists) throw new Error("Agent not found");
            if (!bookingSnap.exists) throw new Error("Booking not found");

            const agent = agentSnap.data() || {};
            const booking = bookingSnap.data() || {};
            const walletData = walletSnap.exists ? walletSnap.data() : { transactions: [] };
            
            const currentBalance = agent.walletBalance || 0;

            if (currentBalance < amount) {
                throw new Error("Insufficient wallet balance");
            }

            // 1. Deduct from User collection
            const newBalance = currentBalance - amount;
            transaction.update(agentRef, { walletBalance: newBalance, updatedAt: new Date().toISOString() });

            // 2. Record Transaction in agent_wallets
            const transactionId = `TXN_${Date.now()}`;
            
            transaction.set(walletRef, {
                ...walletData,
                currentBalance: newBalance,
                updatedAt: new Date().toISOString(),
                transactions: admin.firestore.FieldValue.arrayUnion({
                    id: transactionId,
                    type: 'USAGE',
                    amount: -amount,
                    balanceBefore: currentBalance,
                    balanceAfter: newBalance,
                    reference: bookingId,
                    description: `Flight Booking: ${booking.bookingRefNo}`,
                    timestamp: new Date().toISOString()
                })
            }, { merge: true });

            // 3. Update Booking Payment Status
            transaction.update(bookingRef, {
                'payment.status': 'COMPLETED',
                'payment.method': 'WALLET',
                'payment.paymentDate': new Date().toISOString(),
                'payment.walletDetails': {
                    walletBalanceBefore: currentBalance,
                    deductedAmount: amount,
                    walletBalanceAfter: newBalance
                },
                updatedAt: new Date().toISOString()
            });
        });

        // Trigger TBO Booking (Optional: can be done via separate step or auto-triggered)
        // For now, return success so UI can call /book
        res.json({ success: true, message: "Payment successful" });

    } catch (error: any) {
        console.error("Wallet Payment Error:", error);
        res.status(400).json({ error: error.message });
    }
});

// 3. Razorpay Order Creation
app.post('/api/v1/flights/payment/razorpay/create-order', async (req: Request, res: Response) => {
    try {
        const { agentId, bookingId, amount } = req.body;
        const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
        const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
        if (!keyId || !keySecret) {
            return res.status(500).json({ error: "Razorpay credentials are not configured" });
        }

        const bookingSnap = await db.collection('flight_bookings').doc(bookingId).get();
        if (!bookingSnap.exists) return res.status(404).json({ error: "Booking not found" });
        const booking = bookingSnap.data() || {};

        const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
        const rzpResponse = await axios.post('https://api.razorpay.com/v1/orders', {
            amount: Math.round(amount * 100),
            currency: 'INR',
            receipt: booking.bookingRefNo,
            notes: { agentId, bookingId, type: 'FLIGHT_BOOKING' }
        }, {
            headers: { 'Authorization': `Basic ${auth}` }
        });

        // Store Order Details
        await db.collection('razorpay_orders').doc(rzpResponse.data.id).set({
            ...rzpResponse.data,
            agentId,
            bookingId,
            createdAt: new Date().toISOString()
        });

        res.json({ success: true, order: rzpResponse.data, keyId });
    } catch (error: any) {
        console.error("Razorpay Order Error:", error);
        res.status(500).json({ error: "Gateway error" });
    }
});

// 4. Razorpay Verification
app.post('/api/v1/flights/payment/razorpay/verify', async (req: Request, res: Response) => {
    try {
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature, bookingId } = req.body;
        const keySecret = "ZrR0GK2M5boPxdEZGtc3w7TK";

        const generated_signature = crypto
            .createHmac('sha256', keySecret)
            .update(razorpay_order_id + "|" + razorpay_payment_id)
            .digest('hex');

        if (generated_signature !== razorpay_signature) {
            return res.status(400).json({ success: false, message: "Signature mismatch" });
        }

        // Update Booking
        await db.collection('flight_bookings').doc(bookingId).update({
            'payment.status': 'COMPLETED',
            'payment.method': 'RAZORPAY',
            'payment.paymentDate': new Date().toISOString(),
            'payment.razorpayDetails': {
                orderId: razorpay_order_id,
                paymentId: razorpay_payment_id,
                signature: razorpay_signature
            },
            updatedAt: new Date().toISOString()
        });

        res.json({ success: true, message: "Payment verified" });
    } catch (error: any) {
        console.error("Razorpay Verify Error:", error);
        res.status(500).json({ error: "Verification failed" });
    }
});

// --- Tour Wizard Live Hotel Endpoints ---
app.post('/api/v1/wizard/hotels', async (req: Request, res: Response) => {
    try {
        const { cityName, category, checkIn, nights, adults, children = 0 } = req.body;

        if (!cityName || !category || !checkIn || !nights) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        let minRating = 3, maxRating = 5;
        switch (category) {
            case 'Budget': minRating = 2; maxRating = 3; break;
            case '3 Star': minRating = 3; maxRating = 3; break;
            case '4 Star': minRating = 4; maxRating = 4; break;
            case '5 Star': minRating = 5; maxRating = 5; break;
            case 'Luxury': minRating = 5; maxRating = 5; break;
        }

        const tboCityId = resolveCityAlias(cityName);
        if (!tboCityId) {
            return res.status(404).json({ error: `City mapping not found for ${cityName}` });
        }

        const numRooms = Math.ceil(Number(adults) / 2);
        const roomGuests = [];
        let remainingAdults = Number(adults);
        let remainingChildren = Number(children);

        for (let i = 0; i < numRooms; i++) {
            const roomAdults = i === numRooms - 1 ? remainingAdults : 2;
            const roomChildren = i === numRooms - 1 ? remainingChildren : 0;
            
            roomGuests.push({
                NoOfAdults: roomAdults,
                NoOfChild: roomChildren,
                ChildAge: Array(roomChildren).fill(8)
            });
            
            remainingAdults -= roomAdults;
            remainingChildren -= roomChildren;
        }

        const tboRequest = {
            CheckInDate: formatTboHotelDate(checkIn),
            NoOfNights: Number(nights),
            CountryCode: 'IN',
            CityId: tboCityId,
            PreferredCurrency: 'INR',
            GuestNationality: 'IN',
            NoOfRooms: numRooms,
            RoomGuests: roomGuests,
            MaxRating: maxRating,
            MinRating: minRating,
            IsNearBySearchAllowed: false
        };

        const response = await axios.post(
            `${GATEWAY_URL}/searchHotels`,
            tboRequest,
            {
                headers: {
                    'Content-Type': 'application/json',
                    'X-API-KEY': GATEWAY_API_KEY
                },
                timeout: 60000
            }
        );

        const hotelResults = response.data?.HotelSearchResult?.HotelResults || [];
        const traceId = response.data?.HotelSearchResult?.TraceId || '';
        const filteredHotels = hotelResults.filter((h: any) => h.StarRating >= minRating && h.StarRating <= maxRating);
        const prices = filteredHotels.map((h: any) => h.Price?.OfferedPriceRoundedOff || 0).filter((p: number) => p > 0);
        const minPrice = prices.length > 0 ? Math.min(...prices) : 0;

        res.json({
            status: 'SUCCESS',
            traceId,
            minPrice,
            hotels: filteredHotels.slice(0, 20)
        });
    } catch (error: any) {
        console.error('Wizard search error:', error.message);
        res.status(500).json({ error: 'Search failed' });
    }
});

app.post('/api/v1/wizard/rooms', async (req: Request, res: Response) => {
    try {
        const { traceId, resultIndex, hotelCode } = req.body;
        const response = await axios.post(`${GATEWAY_URL}/getHotelRoom`, {
            TraceId: traceId,
            ResultIndex: Number(resultIndex),
            HotelCode: hotelCode
        }, {
            headers: { 'Content-Type': 'application/json', 'X-API-KEY': GATEWAY_API_KEY }
        });
        res.json(response.data);
    } catch (error: any) {
        res.status(500).json({ error: 'Failed' });
    }
});

app.post('/api/v1/wizard/select-hotel', async (req: Request, res: Response) => {
    try {
        const id = `WIZ_HTL_${Date.now()}`;
        await db.collection('tour_hotels').doc(id).set({ ...req.body, id, createdAt: new Date().toISOString() });
        res.json({ status: 'SUCCESS', id });
    } catch (error: any) {
        res.status(500).json({ error: 'Failed' });
    }
});

// --- TBO Hotel API Routes ---
app.post('/api/v1/hotels/search', async (req: Request, res: Response) => {
    try {
        const {
            destination,
            checkInDate,
            checkOutDate,
            rooms,
            adultsPerRoom,
            childrenPerRoom,
            childAges = [],
            agentId,
            countryCode
        } = req.body;

        if (!destination || !checkInDate || !checkOutDate || !agentId) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        const cityId = destination;
        const checkIn = new Date(checkInDate);
        const checkOut = new Date(checkOutDate);
        const diffTime = Math.abs(checkOut.getTime() - checkIn.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        const gatewayPayload = {
            CheckInDate: checkInDate.split('/').reverse().join('-'), // Ensure YYYY-MM-DD
            NoOfNights: diffDays,
            CountryCode: countryCode || 'IN',
            CityId: Number(cityId),
            PreferredCurrency: 'INR',
            GuestNationality: 'IN',
            NoOfRooms: Number(rooms) || 1,
            RoomGuests: (adultsPerRoom || []).map((adults: number, idx: number) => ({
                NoOfAdults: Number(adults) || 1,
                NoOfChild: Number(childrenPerRoom?.[idx]) || 0,
                ChildAge: Array.isArray(childAges?.[idx]) ? childAges[idx] : []
            })),
            MaxRating: 5,
            MinRating: 1,
            IsNearBySearchAllowed: false
        };

        const response = await axios.post(`${GATEWAY_URL}/searchHotels`, gatewayPayload, {
            headers: {
                'Content-Type': 'application/json',
                'X-API-KEY': GATEWAY_API_KEY
            },
            timeout: 60000
        });

        const searchId = `HOTEL_SEARCH_${Date.now()}`;
        
        // --- Persistence with Truncation (Avoid Firestore 1MB limit) ---
        try {
            const fullResponseString = JSON.stringify(response.data);
            let responseToStore = fullResponseString;
            let isTruncated = false;

            // If exceeds 500KB, truncate the body but keep traceId
            if (fullResponseString.length > 500000) {
                console.log(`Hotel Search response too large (${fullResponseString.length} chars), truncating for Firestore...`);
                isTruncated = true;
                responseToStore = JSON.stringify({
                    HotelSearchResult: {
                        TraceId: response.data.HotelSearchResult?.TraceId,
                        Error: response.data.HotelSearchResult?.Error,
                        Note: "Large search results truncated to save session state.",
                        _truncated: true
                    }
                });
            }

            await db.collection('hotel_searches').doc(searchId).set({
                searchId,
                agentId,
                destination,
                checkInDate,
                checkOutDate,
                request: gatewayPayload,
                response: responseToStore, // Stored as string to handle nesting safely
                isTruncated,
                createdAt: new Date().toISOString(),
                expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString() // 1 hour expiry
            });
        } catch (dbError) {
            console.error('Firestore log error (Hotel Search):', dbError);
        }

        console.log('--- HOTEL SEARCH ROUTE ACTIVE ---');
        console.log('TBO Search Response Status:', response.status);
        console.log('TBO Search Response Body:', JSON.stringify(response.data, null, 2));

        const hotelResults = (response.data.HotelSearchResult?.HotelResults || [])
            .filter((h: any) => h.HotelName && typeof h.HotelName === 'string' && h.HotelName.trim().length > 0)
            .sort((a: any, b: any) => {
                const priceA = a?.Price?.PublishedPriceRoundedOff || a?.Price?.PublishedPrice || 0;
                const priceB = b?.Price?.PublishedPriceRoundedOff || b?.Price?.PublishedPrice || 0;
                return priceA - priceB;
            });
        const traceId = response.data.HotelSearchResult?.TraceId;
        const errorMessage = response.data.HotelSearchResult?.Error?.ErrorMessage;

        if (errorMessage) {
            console.error('TBO Search Error Message:', errorMessage);
        }

        res.json({
            searchId,
            traceId,
            status: 'SUCCESS',
            destination,
            checkInDate,
            checkOutDate,
            nights: Math.ceil((new Date(checkOutDate).getTime() - new Date(checkInDate).getTime()) / (1000 * 60 * 60 * 24)),
            hotels: hotelResults,
            filters: extractHotelFilters(hotelResults),
            message: `Found ${hotelResults.length} hotels`
        });
    } catch (error: any) {
        console.error('Hotel search error:', error.message);
        res.status(500).json({ error: 'Failed to search hotels' });
    }
});

// Use GET /api/agent/hotels/:hotelId instead (Line 1813)
// This route is kept as a stub for compatibility if needed, but redirects to the standard implementation logic internally.
app.post('/api/v1/hotels/details', async (req: Request, res: Response) => {
    try {
        const { hotelId, searchId, resultIndex } = req.body;
        // Construct query-like params for reconciliation
        req.query = { ...req.query, searchId, resultIndex };
        req.params = { ...req.params, hotelId };
        
        // Forward to the main implementation or just keep it simple
        console.log(`[DEPRECATED] Internal POST /api/v1/hotels/details called for ${hotelId}. Please use GET /api/agent/hotels/:hotelId`);
        return handleHotelDetails(req, res);
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
});

app.post('/api/v1/hotels/booking/create', async (req: Request, res: Response) => {
    try {
        const { searchId, hotelCode, hotelData, selectedRoom, queryParams, agentId } = req.body;

        if (!searchId || !hotelCode || !hotelData || !selectedRoom || !agentId) {
            return res.status(400).json({ error: 'Missing required booking data' });
        }

        const bookingId = `HTL_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;
        const bookingRef = `IDEAHTL${Date.now().toString().slice(-6)}`;
        
        const baseAmount = selectedRoom?.TotalFare || selectedRoom?.Price?.PublishedPriceRoundedOff || 0;
        const convenienceFee = 250; 
        const grandTotal = baseAmount + convenienceFee;

        const bookingDoc = {
            bookingId,
            bookingRef,
            agentId,
            searchId,
            hotelCode,
            hotelName: hotelData.HotelName,
            status: 'DRAFT',
            totalAmount: baseAmount,
            convenienceFee,
            grandTotal,
            hotelData,
            selectedRoom,
            queryParams,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        await db.collection('hotel_bookings').doc(bookingId).set(bookingDoc);

        res.json({
            success: true,
            bookingId,
            bookingRef,
            grandTotal,
            message: "Draft booking created"
        });
    } catch (error: any) {
        console.error('Hotel booking create error:', error.message);
        res.status(500).json({ error: 'Failed to create draft booking' });
    }
});

app.post('/api/v1/hotels/payment/wallet', async (req: Request, res: Response) => {
    const { bookingId, amount, agentId, passengers } = req.body;

    try {
        const agentRef = db.collection('users').doc(agentId);
        const bookingRef = db.collection('hotel_bookings').doc(bookingId);
        const walletRef = db.collection('agent_wallets').doc(agentId);

        await db.runTransaction(async (transaction) => {
            const agentSnap = await transaction.get(agentRef);
            const bookingSnap = await transaction.get(bookingRef);
            const walletSnap = await transaction.get(walletRef);

            if (!agentSnap.exists) throw new Error("Agent not found");
            if (!bookingSnap.exists) throw new Error("Booking not found");

            const agent = agentSnap.data() || {};
            const currentBalance = agent.walletBalance || 0;

            if (currentBalance < amount) {
                throw new Error("Insufficient wallet balance");
            }

            // Deduct from agent
            transaction.update(agentRef, { 
                walletBalance: currentBalance - amount,
                updatedAt: new Date().toISOString()
            });

            // Record transaction
            const txnId = `TXN_HTL_${Date.now()}`;
            const walletData = walletSnap.exists ? walletSnap.data() : { transactions: [] };
            transaction.set(walletRef, {
                agentId,
                balance: currentBalance - amount,
                transactions: [
                    {
                        transactionId: txnId,
                        type: 'DEBIT',
                        amount,
                        service: 'HOTEL',
                        reference: bookingId,
                        timestamp: new Date().toISOString(),
                        description: `Payment for Hotel Booking ${bookingId}`
                    },
                    ...(walletData.transactions || []).slice(0, 49)
                ],
                lastUpdatedAt: new Date().toISOString()
            });

            // Update booking status
            transaction.update(bookingRef, {
                status: 'PAID',
                paymentMethod: 'WALLET',
                passengers,
                updatedAt: new Date().toISOString()
            });
        });

        res.json({ success: true, message: "Payment processed successfully via wallet" });
    } catch (error: any) {
        console.error("Hotel Wallet Payment Error:", error);
        res.status(400).json({ error: error.message });
    }
});

app.post('/api/v1/hotels/payment/razorpay/create-order', async (req: Request, res: Response) => {
    try {
        const { bookingId, amount, receipt } = req.body;
        const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
        const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
        if (!keyId || !keySecret) {
            return res.status(500).json({ error: "Razorpay credentials are not configured" });
        }

        const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
        const rzpResponse = await axios.post('https://api.razorpay.com/v1/orders', {
            amount: Math.round(amount * 100), // convert to paise
            currency: "INR",
            receipt: receipt || bookingId,
            notes: { bookingId, type: 'HOTEL_BOOKING' }
        }, {
            headers: { 'Authorization': `Basic ${auth}` }
        });
        // Store Order Details
        await db.collection('razorpay_orders').doc(rzpResponse.data.id).set({
            ...rzpResponse.data,
            agentId: req.body.agentId || 'UNKNOWN_AGENT',
            bookingId,
            createdAt: new Date().toISOString()
        });

        res.json({ success: true, order: rzpResponse.data, keyId });
    } catch (error: any) {
        console.error("Razorpay Hotel Order Error:", error.response?.data || error.message);
        res.status(500).json({ error: "Failed to create Razorpay order" });
    }
});

app.post('/api/v1/hotels/payment/razorpay/verify', async (req: Request, res: Response) => {
    try {
        const {
            bookingId,
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature,
            passengers
        } = req.body;

        const keySecret = "ZrR0GK2M5boPxdEZGtc3w7TK";

        const body = razorpay_order_id + "|" + razorpay_payment_id;
        const expectedSignature = crypto
            .createHmac("sha256", keySecret)
            .update(body.toString())
            .digest("hex");

        if (expectedSignature !== razorpay_signature) {
            return res.status(400).json({ error: "Invalid payment signature" });
        }

        const bookingRef = db.collection('hotel_bookings').doc(bookingId);
        await bookingRef.update({
            status: 'PAID',
            paymentMethod: 'RAZORPAY',
            'payment.razorpayDetails': {
                orderId: razorpay_order_id,
                paymentId: razorpay_payment_id,
                signature: razorpay_signature
            },
            passengers,
            updatedAt: new Date().toISOString()
        });

        res.json({ success: true, message: "Hotel payment verified" });
    } catch (error: any) {
        console.error("Razorpay Hotel Verify Error:", error);
        res.status(500).json({ error: "Verification failed" });
    }
});

app.post('/api/v1/hotels/book', async (req: Request, res: Response) => {
    try {
        const { bookingId, agentId, guests: inputGuests, specialRequests } = req.body;

        // 1. Get local booking doc
        const bookingSnap = await db.collection('hotel_bookings').doc(bookingId).get();
        if (!bookingSnap.exists) return res.status(404).json({ error: 'Booking record not found' });
        const booking = bookingSnap.data() || {};

        // 2. Security Check: Must be PAID
        if (booking.status !== 'PAID') return res.status(403).json({ error: 'Payment not verified' });

        // 3. Extract Context
        const hotelCode = booking.hotelCode;
        const resultIndex = booking.selectedRoom?.ResultIndex || booking.selectedRoom?.RoomIndex;
        
        const searchDoc = await db.collection('hotel_searches').doc(booking.searchId).get();
        const searchData = searchDoc.exists ? searchDoc.data() : null;
        
        let traceId = searchData?.traceId;
        if (!traceId && searchData?.response) {
            try {
                const resp = typeof searchData.response === 'string' ? JSON.parse(searchData.response) : searchData.response;
                traceId = resp.HotelSearchResult?.TraceId;
            } catch (e) { console.error("[HotelBook] TraceId extraction failed:", e); }
        }

        // 4. Guest Validation & Mapping
        // TBO expects HotelRoomsDetails array. If inputGuests is flat, we map it to the first room.
        // For multi-room, we'll need a more complex mapping in the future.
        const sanitizedGuests = (inputGuests || booking.passengers || []).map((g: any) => sanitizeHotelGuest(g));
        
        const tboBookingPayload: any = {
            ResultIndex: resultIndex,
            HotelCode: hotelCode,
            HotelName: booking.hotelName,
            TraceId: traceId,
            GuestNationality: sanitizedGuests[0]?.nationality || 'IN',
            HotelRoomsDetails: [
                {
                    RoomIndex: booking.selectedRoom?.RoomIndex || 1,
                    RoomTypeCode: booking.selectedRoom?.RoomTypeCode,
                    RoomTypeName: booking.selectedRoom?.RoomTypeName,
                    RatePlanCode: booking.selectedRoom?.RatePlanCode,
                    HotelPassenger: sanitizedGuests.map((g: any, idx: number) => ({
                        Title: g.title,
                        FirstName: g.firstName,
                        LastName: g.lastName,
                        PaxType: g.type === 'Adult' ? 1 : 2,
                        Age: g.age || 30,
                        LeadPassenger: idx === 0,
                        Phoneno: g.phone || '9876543210',
                        Email: g.email || 'info@ideaholiday.com'
                    }))
                }
            ]
        };

        console.log('[HotelBook] TBO Request Payload:', JSON.stringify(tboBookingPayload, null, 2));

        // 5. Execute Booking with SILENT REFRESH
        let response: any;
        let tboError: string | null = null;

        try {
            response = await axios.post(`${GATEWAY_URL}/bookHotel`, tboBookingPayload, {
                headers: { 'Content-Type': 'application/json', 'X-API-KEY': GATEWAY_API_KEY }
            });
        } catch (err: any) {
            response = err.response;
            tboError = err.response?.data?.error || err.message;
        }

        // --- SILENT REFRESH for TraceId/Session Expired ---
        const rawData = response?.data;
        const errorMsg = (rawData?.Error?.ErrorMessage || rawData?.Message || tboError || "").toLowerCase();

        if (errorMsg.includes('expired') || errorMsg.includes('traceid') || errorMsg.includes('session')) {
            console.log("[HotelBook] Session expired. Attempting SILENT REFRESH via room details...");
            try {
                // Re-block/refresh room to get new TraceId
                const refreshRes = await axios.post(`${GATEWAY_URL}/blockRoom`, {
                    HotelId: hotelCode,
                    ResultIndex: resultIndex,
                    TraceId: traceId,
                    HotelCode: hotelCode
                }, { headers: { 'X-API-KEY': GATEWAY_API_KEY } });

                const newTraceId = refreshRes.data?.HotelSearchResult?.TraceId || refreshRes.data?.TraceId;
                if (newTraceId) {
                    console.log("[HotelBook] Success! New TraceId:", newTraceId);
                    tboBookingPayload.TraceId = newTraceId;
                    response = await axios.post(`${GATEWAY_URL}/bookHotel`, tboBookingPayload, {
                        headers: { 'Content-Type': 'application/json', 'X-API-KEY': GATEWAY_API_KEY }
                    });
                }
            } catch (retryErr: any) {
                console.error("[HotelBook] Refresh failed:", retryErr.message);
            }
        }

        console.log('[HotelBook] TBO Final Response:', JSON.stringify(response?.data, null, 2));

        const finalData = response?.data?.HotelSearchResult || response?.data;
        if (response?.status !== 200 || finalData?.Error?.ErrorCode !== 0) {
            const err = finalData?.Error?.ErrorMessage || "Booking rejection from supplier.";
            return res.status(400).json({ status: 'FAILED', error: `TBO: ${err}` });
        }

        const confirmationNo = finalData.ConfirmationNo || finalData.BookingId || `HTL_CONF_${Date.now()}`;
        
        // 6. Finalize Firestore
        await db.collection('hotel_bookings').doc(bookingId).update({
            tboResponse: response.data,
            confirmationNo: confirmationNo,
            bookingId_TBO: confirmationNo,
            status: 'CONFIRMED',
            updatedAt: new Date().toISOString()
        });

        // 7. Audit Log
        await logBookingTransaction({
            agentId,
            type: 'HOTEL',
            action: 'BOOK',
            request: tboBookingPayload,
            response: response.data,
            traceId: tboBookingPayload.TraceId,
            bookingId,
            status: 'SUCCESS'
        });

        res.json({
            status: 'SUCCESS',
            bookingId: bookingId,
            bookingRef: booking.bookingRef,
            confirmationNo: confirmationNo,
            message: 'Hotel booked successfully.',
            hotelName: booking.hotelName
        });

    } catch (error: any) {
        console.error('Hotel booking error:', error.message);
        res.status(500).json({ error: 'Critical failure during booking sync.' });
    }
});

// --- NEW AGENT HOTEL BOOKING FLOW ---

const calculateNights = (checkIn: string, checkOut: string): number => {
    const start = new Date(checkIn);
    const end = new Date(checkOut);
    const diff = end.getTime() - start.getTime();
    return Math.max(1, Math.ceil(diff / (1000 * 60 * 60 * 24)));
};

const LEGACY_TBO_CITY_ID_FIXES: Record<string, string> = {
    '111756': '130443', // Delhi (legacy -> valid)
    '109594': '111124', // Bengaluru (legacy -> valid)
    '118228': '145710', // Hyderabad (legacy -> valid)
    '110695': '127343', // Chennai (legacy -> valid)
    '130445': '144306', // Mumbai (stale -> valid)
    '130447': '111124', // Bengaluru (stale -> valid)
    '130449': '145710', // Hyderabad (stale -> valid)
    '130448': '127343', // Chennai (stale -> valid)
    '149221': '144092', // Bangkok (stale -> valid)
    '132715': '132068', // Pattaya (stale -> valid)
    '134107': '131529', // Phuket (stale -> valid)
    '140927': '138703', // Singapore (stale -> valid)
    '125114': '124015', // Krabi (stale -> valid)
    '115201': '124943', // Koh Samui (stale -> valid)
};

const CITY_NAME_TBO_ID_HINTS: Record<string, string> = {
    'delhi': '130443',
    'new delhi': '130443',
    'mumbai': '144306',
    'bombay': '144306',
    'bangalore': '111124',
    'bengaluru': '111124',
    'hyderabad': '145710',
    'chennai': '127343',
    'goa': '119805',
    'dubai': '115936',
    'bangkok': '144092',
    'pattaya': '132068',
    'phuket': '131529',
    'singapore': '138703',
    'krabi': '124015',
    'koh samui': '124943',
    'kuala lumpur': '123768',
    'langkawi': '100105',
    'da nang': '108178',
    'nha trang': '130182',
    'phu quoc': '147178',
};

const normalizeCityHintName = (rawName?: string): string => {
    const stripped = String(rawName || '').replace(/\(\s*\d+\s*\)\s*$/, '');
    return normalizeCityName(resolveCityAlias(stripped));
};

const normalizeAndFixCityIdString = (rawId: string | number | undefined, rawName?: string): string => {
    const baseId = String(rawId || '').trim();
    const normalizedName = rawName ? normalizeCityHintName(rawName) : '';
    const hintId = normalizedName ? CITY_NAME_TBO_ID_HINTS[normalizedName] : '';
    const correctedId = LEGACY_TBO_CITY_ID_FIXES[baseId] || baseId;
    if (/^\d+$/.test(correctedId)) return correctedId;
    return /^\d+$/.test(hintId) ? hintId : '';
};

const normalizeAndFixCityIdNumber = (rawId: string | number | undefined, rawName?: string): number => {
    const fixed = normalizeAndFixCityIdString(rawId, rawName);
    return fixed ? Number(fixed) : NaN;
};

const normalizeCityRecord = (rawCity: any): any | null => {
    const rawName = String(rawCity?.name || rawCity?.CityName || rawCity?.cityName || rawCity?.Name || '').trim();
    const normalizedId = normalizeAndFixCityIdString(
        rawCity?.id || rawCity?.CityId || rawCity?.DestinationId || rawCity?.CityCode || rawCity?.Code || '',
        rawName
    );

    if (!rawName || !normalizedId) return null;

    const countryCode = String(rawCity?.countryCode || rawCity?.CountryCode || '').trim().toUpperCase();
    const country = String(rawCity?.country || rawCity?.CountryName || rawCity?.Country || '').trim();

    return {
        ...rawCity,
        id: normalizedId,
        name: rawName,
        nameLower: normalizeCityName(rawName),
        countryCode: countryCode || undefined,
        country: country || undefined
    };
};

// Optimized Firestore city lookup (prefix search + boosting + aliases)
app.get('/api/agent/hotels/cities', async (req: Request, res: Response) => {
    try {
        const query = ((req.query.q as string) || '').toLowerCase().trim();
        const countryCode = (req.query.countryCode as string) || '';
        console.log(`[CitySearch] Searching for: "${query}" (Country: ${countryCode || 'ANY'})`);

        let cities: any[] = [];

        // 🎯 QUICK FALLBACK: Hardcoded popular TBO City IDs if DB is empty or search fails
        // This ensures the builder works for major hubs even without a full sync.
        const POPULAR_FALLBACKS = [
            { id: "119805", name: "Goa", nameLower: "goa", countryCode: "IN", isPopular: true, priority: 1 },
            { id: "144306", name: "Mumbai", nameLower: "mumbai", countryCode: "IN", isPopular: true, priority: 2 },
            { id: "130443", name: "Delhi", nameLower: "delhi", countryCode: "IN", isPopular: true, priority: 3 },
            { id: "111124", name: "Bengaluru", nameLower: "bengaluru", countryCode: "IN", isPopular: true, priority: 4 },
            { id: "115936", name: "Dubai", nameLower: "dubai", countryCode: "AE", isPopular: true, priority: 5 },
            { id: "144092", name: "Bangkok", nameLower: "bangkok", countryCode: "TH", isPopular: true, priority: 6 },
            { id: "132068", name: "Pattaya", nameLower: "pattaya", countryCode: "TH", isPopular: true, priority: 7 },
            { id: "131529", name: "Phuket", nameLower: "phuket", countryCode: "TH", isPopular: true, priority: 8 },
            { id: "138703", name: "Singapore", nameLower: "singapore", countryCode: "SG", isPopular: true, priority: 9 },
            { id: "145710", name: "Hyderabad", nameLower: "hyderabad", countryCode: "IN", isPopular: true, priority: 10 },
            { id: "127343", name: "Chennai", nameLower: "chennai", countryCode: "IN", isPopular: true, priority: 11 }
        ];

        try {
            if (!query) {
                // Return top popular cities if no query
                // NOTE: This requires a composite index on isPopular and priority if using both
                // Falling back to simple query if index is missing
                const snapshot = await db.collection('hotel_cities')
                    .where('isPopular', '==', true)
                    .orderBy('priority', 'asc')
                    .limit(20)
                    .get();
                cities = snapshot.docs
                    .map(doc => normalizeCityRecord({ id: doc.id, ...doc.data() }))
                    .filter((city): city is Record<string, any> => Boolean(city));
            } else {
                // 1. Alias Mapping
                const ALIAS_MAP: Record<string, string> = {
                    'bombay': 'mumbai',
                    'bangalore': 'bengaluru',
                    'panjim': 'goa',
                    'madras': 'chennai',
                    'calcutta': 'kolkata',
                    'gurgaon': 'gurugram'
                };
                const searchTerm = ALIAS_MAP[query] || query;

                // 1. Try Live TBO Lookup FIRST if searchTerm is specific enough
                if (searchTerm.length >= 3) {
                    console.log(`[CitySearch] Attempting live TBO lookup for "${searchTerm}"...`);
                    try {
                        let tboLookupRes = await axios.post(`${GATEWAY_URL}/hotelCityList`, {
                            SearchTerm: searchTerm,
                            CountryCode: countryCode || "",
                            ReturnNewCityCodes: true 
                        }, {
                            headers: { 'Content-Type': 'application/json', 'X-API-KEY': GATEWAY_API_KEY },
                            timeout: 5000
                        });

                        // 🎯 TBO FIX: If country-specific search failed, try global search
                        if ((!tboLookupRes.data?.CityList || tboLookupRes.data.CityList.length === 0) && countryCode) {
                            console.log(`[CitySearch] No results for ${searchTerm} in ${countryCode}. Retrying global search...`);
                            tboLookupRes = await axios.post(`${GATEWAY_URL}/hotelCityList`, {
                                SearchTerm: searchTerm,
                                CountryCode: "",
                                ReturnNewCityCodes: true 
                            }, {
                                headers: { 'Content-Type': 'application/json', 'X-API-KEY': GATEWAY_API_KEY },
                                timeout: 5000
                            });
                        }

                        if (tboLookupRes.data?.CityList && Array.isArray(tboLookupRes.data.CityList)) {
                            cities = tboLookupRes.data.CityList
                                .map((c: any) => normalizeCityRecord({
                                    id: c.CityId || c.DestinationId || c.CityCode || c.Code || c.id || "",
                                    name: c.CityName || c.cityName || c.Name || "",
                                    countryCode: c.CountryCode || c.countryCode || c.Country || "",
                                    country: c.CountryName || c.countryName || c.Country || "",
                                    isPopular: false
                                }))
                                .filter((city: any) => Boolean(city));
                            console.log(`[CitySearch] Live TBO lookup found ${cities.length} cities.`);
                            
                            // Optional: Update Firestore in background if matches are good
                            if (cities.length > 0) {
                                Promise.all(cities.slice(0, 5).map(async (city) => {
                                    try {
                                        await db.collection('hotel_cities').doc(city.id).set(city, { merge: true });
                                    } catch (e) { /* ignore */ }
                                })).catch(() => {});
                            }
                        }
                    } catch (tboErr: any) {
                        console.error(`[CitySearch] Live TBO lookup failed:`, tboErr.message);
                    }
                }

                // 2. Fallback to Firestore if live lookup yielded nothing or was skipped
                if (cities.length === 0) {
                    const snapshot = await db.collection('hotel_cities')
                        .where('nameLower', '>=', searchTerm)
                        .where('nameLower', '<=', searchTerm + '\uf8ff')
                        .limit(20)
                        .get();
                    cities = snapshot.docs
                        .map(doc => normalizeCityRecord({ id: doc.id, ...doc.data() }))
                        .filter((city): city is Record<string, any> => Boolean(city));
                }

                // 3. Last fallback to hardcoded list
                if (cities.length === 0) {
                    cities = POPULAR_FALLBACKS.filter(c => c.nameLower.startsWith(searchTerm) && (!countryCode || c.countryCode === countryCode.toUpperCase()));
                }

                // 4. Post-search ranking
                const getMatchRank = (city: any): number => {
                    const cityName = normalizeCityName(String(city?.name || ''));
                    if (!searchTerm) return 3;
                    if (cityName === searchTerm) return 0;
                    if (cityName.startsWith(searchTerm)) return 1;
                    if (cityName.includes(searchTerm)) return 2;
                    return 3;
                };

                cities.sort((a, b) => {
                    const aMatchRank = getMatchRank(a);
                    const bMatchRank = getMatchRank(b);
                    if (aMatchRank !== bMatchRank) return aMatchRank - bMatchRank;
                    if (a.isPopular !== b.isPopular) return b.isPopular ? -1 : 1;
                    if (a.priority !== b.priority) return a.priority - b.priority;
                    return a.name.localeCompare(b.name);
                });
            }
        } catch (dbError: any) {
            console.warn('[CitySearch] Firestore query failed, possibly missing index:', dbError.message);
            // Fallback to local pop list if Firestore fails
            cities = POPULAR_FALLBACKS.filter(c => (!query || c.nameLower.startsWith(query)) && (!countryCode || c.countryCode === countryCode.toUpperCase()));
        }

        const uniqueCityMap = new Map<string, any>();
        for (const city of cities) {
            const normalizedCity = normalizeCityRecord(city);
            if (!normalizedCity) continue;
            if (!uniqueCityMap.has(normalizedCity.id)) {
                uniqueCityMap.set(normalizedCity.id, normalizedCity);
            }
        }
        cities = Array.from(uniqueCityMap.values());

        console.log(`[CitySearch] Found ${cities.length} total results`);

        res.json({ 
            success: true, 
            cities: cities.slice(0, 20).map(c => ({
                id: c.id,
                name: c.name,
                countryCode: c.countryCode,
                country: c.country || ''
            }))
        });
    } catch (error: any) {
        console.error('[CitySearch] Fatal error:', error.message);
        res.status(200).json({ success: false, cities: [], error: error.message });
    }
});


// Admin Sync route for TBO Cities (Enhanced)
app.post('/api/agent/hotels/cities/sync', async (req: Request, res: Response) => {
    try {
        const apiKey = req.headers['x-sync-key'];
        if (apiKey !== GATEWAY_API_KEY) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const countries = ['IN', 'AE', 'SG', 'TH', 'VN', 'MY', 'LK', 'ID', 'MV', 'NP', 'HK', 'MO', 'JP', 'KR', 'GB', 'FR', 'IT', 'NL', 'ES', 'DE', 'CH', 'AT', 'TR', 'US', 'CA', 'AU', 'NZ', 'ZA', 'MU', 'SC', 'CZ', 'PT', 'GR', 'HU', 'BE', 'DK', 'SE', 'NO', 'FI', 'PL', 'EG', 'QA', 'SA', 'PH'];
        
        const POPULAR_CONFIG: Record<string, { priority: number, aliases?: string[] }> = {
            'delhi': { priority: 1, aliases: ['new delhi', 'ncr'] },
            'mumbai': { priority: 2, aliases: ['bombay'] },
            'bangalore': { priority: 3, aliases: ['bengaluru'] },
            'dubai': { priority: 4, aliases: ['dxb'] },
            'bangkok': { priority: 5, aliases: ['bkk'] },
            'singapore': { priority: 6, aliases: ['sin'] },
            'goa': { priority: 7, aliases: ['panjim', 'panaji'] },
            'phuket': { priority: 8, aliases: ['hkt'] },
            'hyderabad': { priority: 9, aliases: [] },
            'chennai': { priority: 10, aliases: ['madras'] },
        };

        res.json({ success: true, message: 'MakeMyTrip-level city sync started in background' });

        (async () => {
            console.log(`[AdminSync] Starting Advanced City Sync...`);
            
            // Re-sync logic: We could delete first, but merge:true is safer for production
            // If the user strictly wants a rebuild, we could wipe the collection
            // await deleteCollection(db, 'hotel_cities');

            for (const countryCode of countries) {
                try {
                    // Using the DestinationCities endpoint which maps to TBO's Destination Search Static Data
                    const cityRes = await axios.post(`${GATEWAY_URL}/destinationCities`, {
                        countryCode,
                        returnNewCityCodes: true
                    }, {
                        headers: { 'Content-Type': 'application/json', 'X-API-KEY': GATEWAY_API_KEY },
                        timeout: 90000
                    });

                    const rawCities = cityRes.data?.CityList || cityRes.data?.cityList || [];
                    if (Array.isArray(rawCities)) {
                        console.log(`[AdminSync] Processing ${rawCities.length} cities for ${countryCode}`);
                        const batchSize = 500;
                        for (let i = 0; i < rawCities.length; i += batchSize) {
                            const batch = db.batch();
                            const chunk = rawCities.slice(i, i + batchSize);
                            chunk.forEach((c: any) => {
                                const name = c.CityName || c.cityName || c.Name || c.name;
                                const id = normalizeAndFixCityIdString(
                                    c.CityId || c.DestinationId || c.CityCode || c.cityCode || c.Code || c.id,
                                    name
                                );
                                if (id && name) {
                                    const normalizedName = normalizeCityName(name);
                                    const config = POPULAR_CONFIG[normalizedName];
                                    batch.set(db.collection('hotel_cities').doc(id), {
                                        id, 
                                        name, 
                                        nameLower: normalizedName, 
                                        countryCode,
                                        isPopular: !!config,
                                        priority: config ? config.priority : 999,
                                        aliases: config ? config.aliases : [],
                                        updatedAt: admin.firestore.FieldValue.serverTimestamp()
                                    }, { merge: true });
                                }
                            });
                            await batch.commit();
                        }
                    }
                } catch (err: any) {
                    console.error(`[AdminSync] ${countryCode} failed:`, err.message);
                }
            }
            console.log('[AdminSync] Advanced city sync completed.');
        })().catch(err => console.error('[AdminSync] Fatal error:', err));

    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
});


app.post('/api/agent/hotels/search', async (req: Request, res: Response) => {
    try {
        const {
            destination,
            checkIn,
            checkInDate,
            checkOut,
            checkOutDate,
            countryCode,
            rooms,
            guestsPerRoom,
            adultsPerRoom,
            childrenPerRoom,
            childAges = [],
            agentId,
            page = 1,
            limit = 20,
            priceMin,
            priceMax,
            starRating = 1,
            sortBy = 'recommended'
        } = req.body;

        const finalCheckIn = checkIn || checkInDate;
        const finalCheckOut = checkOut || checkOutDate;
        const finalRoomsCount = Number(rooms) || 1;

        if (!destination || !finalCheckIn || !finalCheckOut) {
            return res.status(400).json({ error: 'Missing required search parameters' });
        }

        let guestConfig = [];
        if (adultsPerRoom && Array.isArray(adultsPerRoom)) {
            guestConfig = adultsPerRoom.map((adults, idx) => ({
                NoOfAdults: Number(adults) || 2,
                NoOfChild: Number(childrenPerRoom?.[idx]) || 0,
                ChildAge: childAges[idx] || []
            }));
        } else {
            guestConfig = Array(finalRoomsCount).fill({
                NoOfAdults: Number(guestsPerRoom) || 2,
                NoOfChild: 0,
                ChildAge: []
            });
        }

        // 🎯 TBO FIX: CityId MUST be a number, dates MUST be DD/MM/YYYY
        const destinationLabel = String(req.body.destinationLabel || '').trim();
        let targetCityId = normalizeAndFixCityIdNumber(destination, destinationLabel);
        let tboCountryCode = countryCode || 'IN';

        const destinationHintId = normalizeAndFixCityIdNumber('', destinationLabel);
        if (!isNaN(targetCityId) && targetCityId && !isNaN(destinationHintId) && destinationHintId && targetCityId !== destinationHintId) {
            const staleIds = new Set([111756, 109594, 118228, 110695, 130445, 130447, 130449, 130448, 149221, 132715, 134107, 140927, 125114, 115201]);
            if (staleIds.has(targetCityId)) {
                console.log(`[HotelSearch] Correcting stale CityId ${targetCityId} using destinationLabel "${destinationLabel}" -> ${destinationHintId}`);
                targetCityId = destinationHintId;
            }
        }

        // Validation: If destination is not a valid number, we need to fail fast or re-lookup
        if (isNaN(targetCityId) || !targetCityId) {
             console.warn(`[HotelSearch] Invalid CityId: ${destination}. Attempting reverse lookup.`);
             if (destinationLabel) {
                 const resolvedName = normalizeCityHintName(destinationLabel);
                 const citySnap = await db.collection('hotel_cities')
                    .where('nameLower', '==', resolvedName)
                    .limit(1)
                    .get();
                 
                 if (!citySnap.empty) {
                     const cityData = citySnap.docs[0].data();
                     targetCityId = normalizeAndFixCityIdNumber(citySnap.docs[0].id, cityData?.name);
                     if (cityData.countryCode) tboCountryCode = cityData.countryCode;
                     console.log(`[HotelSearch] Resolved ${destinationLabel} to CityId: ${targetCityId} (Country: ${tboCountryCode})`);
                 }
             }
        } else {
            // Even if CityId is provided as a number, let's verify/enrich the countryCode from our DB cache
            // This is CRITICAL for international cities where the frontend might only send the CityId.
            try {
                const cityDocSnap = await db.collection('hotel_cities').doc(String(targetCityId)).get();
                if (cityDocSnap.exists) {
                    const docData = cityDocSnap.data();
                    if (docData?.countryCode && (!countryCode || countryCode === 'IN')) {
                        tboCountryCode = docData.countryCode;
                        console.log(`[HotelSearch] Using cached countryCode for CityId ${targetCityId}: ${tboCountryCode}`);
                    }
                    if (destinationLabel) {
                        const cachedName = normalizeCityName(String(docData?.name || ''));
                        const normalizedLabel = normalizeCityHintName(destinationLabel);
                        if (cachedName && normalizedLabel && cachedName !== normalizedLabel) {
                            console.warn(`[HotelSearch] Label/CityId name mismatch (${normalizedLabel} vs ${cachedName}); retaining selected CityId ${targetCityId}`);
                        }
                    }
                }
            } catch (cityLookupError: any) {
                console.warn(`[HotelSearch] City cache lookup skipped for ${targetCityId}: ${cityLookupError.message}`);
            }
        }

        if (isNaN(targetCityId) || !targetCityId) {
            return res.status(200).json({ 
                success: false, 
                error: 'Required mapping "CityId" not found. Please select a city from the dropdown.',
                code: 'INVALID_CITY_MAPPING'
            });
        }

        const tboRequest = {
            CheckInDate: formatTboHotelDate(finalCheckIn),
            NoOfNights: calculateNights(finalCheckIn, finalCheckOut),
            CountryCode: tboCountryCode,
            CityId: targetCityId, 
            PreferredCurrency: 'INR',
            GuestNationality: 'IN',
            NoOfRooms: finalRoomsCount,
            RoomGuests: guestConfig,
            MaxRating: 5,
            MinRating: 1,
            IsNearBySearchAllowed: false
        };

        console.log(`[HotelSearch] Calling TBO with Payload:`, JSON.stringify(tboRequest));

        let response: any;
        try {
            response = await axios.post(`${GATEWAY_URL}/searchHotels`, tboRequest, {
                headers: { 'Content-Type': 'application/json', 'X-API-KEY': GATEWAY_API_KEY },
                timeout: 60000
            });
        } catch (apiErr: any) {
            const upstreamStatus = apiErr.response?.status;
            const upstreamData = apiErr.response?.data;
            const upstreamMessage =
                upstreamData?.Error?.ErrorMessage ||
                upstreamData?.message ||
                upstreamData?.error ||
                apiErr.message;
            console.error(`[HotelSearch] Gateway call failed [${upstreamStatus || 'NET_ERROR'}]:`, apiErr.message);
            
            // 🎯 FIXED: Distinguish between Auth error and Connectivity error
            if (upstreamStatus === 401) {
                return res.status(401).json({ 
                    success: false, 
                    error: 'Unauthorized: Gateway rejected X-API-KEY. New key may be required.' 
                });
            }

            return res.status(upstreamStatus || 502).json({
                success: false,
                status: 'ERROR',
                error: upstreamMessage,
                details: upstreamData || apiErr.message
            });
        }

        // 🎯 TBO FIX: Check for Error object in Response (Handles both wrapped and flat structures)
        const finalData = response.data?.HotelSearchResult || response.data;
        
        if (finalData?.Error && finalData.Error.ErrorCode !== 0) {
            console.error(`[HotelSearch] TBO returned error:`, finalData.Error);
            return res.json({
                success: false,
                status: 'FAILED',
                error: finalData.Error.ErrorMessage || 'Supplier error occurred',
                details: finalData.Error
            });
        }

        const traceId = finalData?.TraceId;
        const hotelResults = (finalData?.HotelResults || []);
        
        console.log(`[HotelSearch] Found ${hotelResults.length} properties. TraceId: ${traceId}`);
        if (hotelResults.length === 0) {
            console.log(`[HotelSearch] RAW RESPONSE PREVIEW:`, JSON.stringify(response.data).substring(0, 500));
        }

        // Unified Log
        await logBookingTransaction({
            agentId: agentId || 'UNKNOWN',
            type: 'HOTEL',
            action: 'SEARCH',
            request: tboRequest,
            response: response.data,
            traceId,
            status: hotelResults.length > 0 ? 'SUCCESS' : 'EMPTY'
        });

        const searchId = `HOTEL_SEARCH_${Date.now()}`;
        let hotels = hotelResults.map((h: any) => {
            const finalPrice = h.Price?.PublishedPriceRoundedOff || h.Price?.PublishedPrice || 0;
            const nights = calculateNights(finalCheckIn, finalCheckOut);
            return {
                hotelId: h.HotelCode,
                hotelName: h.HotelName,
                address: h.Address,
                city: destination,
                latitude: h.Latitude,
                longitude: h.Longitude,
                imageUrl: h.HotelPicture || 'https://via.placeholder.com/400x300',
                starRating: h.StarRating || 3,
                finalPrice: finalPrice,
                totalPrice: finalPrice * nights,
                currency: 'INR',
                nights: nights,
                amenities: [],
                mealPlan: h.MealPlan || 'RO',
                available: true,
                resultIndex: h.ResultIndex,
                categoryId: h.SupplierHotelCodes?.[0]?.CategoryId || h.CategoryId || ""
            };
        });

        // Apply Filters
        if (priceMin) hotels = hotels.filter((h: any) => h.finalPrice >= priceMin);
        if (priceMax) hotels = hotels.filter((h: any) => h.finalPrice <= priceMax);
        if (starRating) hotels = hotels.filter((h: any) => h.starRating >= starRating);

        // Sorting
        if (sortBy === 'price_asc') hotels.sort((a: any, b: any) => a.finalPrice - b.finalPrice);
        else if (sortBy === 'price_desc') hotels.sort((a: any, b: any) => b.finalPrice - a.finalPrice);
        else if (sortBy === 'rating_desc') hotels.sort((a: any, b: any) => b.starRating - a.starRating);

        const total = hotels.length;
        const startIdx = (page - 1) * limit;
        const paginatedHotels = hotels.slice(startIdx, startIdx + limit);

        try {
            await db.collection('hotel_searches').doc(searchId).set({
                searchId,
                traceId,
                destination,
                checkIn: finalCheckIn,
                checkOut: finalCheckOut,
                rooms,
                guestsPerRoom,
                adultsPerRoom,
                childrenPerRoom,
                request: tboRequest,
                hotels: hotels, 
                response: JSON.stringify(response.data),
                createdAt: new Date().toISOString()
            });
        } catch (e) { console.error("Cache error:", e); }

        res.json({
            success: true,
            status: 'SUCCESS',
            searchId,
            traceId,
            nights: calculateNights(finalCheckIn, finalCheckOut),
            hotels: paginatedHotels,
            total,
            page,
            limit
        });
    } catch (error: any) {
        console.error('[HotelSearch] Fatal error:', error.response?.data || error.message);
        res.status(500).json({ 
            success: false, 
            status: 'ERROR',
            error: 'Failed to search hotels. Please check your connection or city selection.',
            details: error.response?.data || error.message
        });
    }
});

// Main Hotel Details Implementation
const handleHotelDetails = async (req: Request, res: Response) => {
    try {
        const { hotelId } = req.params;
        const { 
            checkIn, checkInDate, 
            checkOut, checkOutDate, 
            rooms, guestsPerRoom, 
            searchId, resultIndex, traceId: explicitTraceId 
        } = req.query as any;

        let traceId = null;
        let searchData: any = null;
        if (searchId) {
            const searchSnap = await db.collection('hotel_searches').doc(searchId).get();
            if (searchSnap.exists) {
                searchData = searchSnap.data();
                const searchContext = getHotelSearchContext(searchData);
                traceId = searchContext.traceId || null;
                console.log(`[HotelDetails] Restored TraceId: ${traceId} from searchId: ${searchId}`);
            }
        }

        if (!traceId && explicitTraceId) {
            traceId = explicitTraceId;
            console.log(`[HotelDetails] Using explicit TraceId: ${traceId}`);
        }

        const finalCheckIn = checkIn || checkInDate || searchData?.checkInDate || searchData?.checkIn;
        const finalCheckOut = checkOut || checkOutDate || searchData?.checkOutDate || searchData?.checkOut;
        
        if (!traceId || !finalCheckIn) {
            console.error('[HotelDetails] Missing critical context:', { traceId, finalCheckIn, searchId });
            return res.status(400).json({ success: false, error: 'Missing search context. Please try searching again.' });
        }

        // NEW: Grab the authentic CategoryId embedded by TBO (e.g. "1###00008987").
        const hotelFromSearch = searchData?.hotels?.find((h: any) => String(h.hotelId) === String(hotelId));
        const categoryId = hotelFromSearch?.categoryId || "";
        const nights = calculateNights(finalCheckIn, finalCheckOut);
        // Use the raw ResultIndex provided by the search response/frontend
        const validResultIndex = (resultIndex !== undefined && resultIndex !== null)
            ? Number(resultIndex)
            : Number(hotelFromSearch?.resultIndex || 0);

        console.log(`[HotelDetails] stays: ${nights} nights | index: ${validResultIndex} | dates: ${finalCheckIn} - ${finalCheckOut}`);

        const roomPayload = {
            TraceId: traceId,
            HotelCode: hotelId,
            ResultIndex: validResultIndex
        };

        const infoPayload = {
            TraceId: traceId,
            HotelCode: hotelId,
            ResultIndex: validResultIndex,
            CategoryId: categoryId
        };

        console.log(`[HotelDetails] Proxying: ${hotelId} | CategoryId: ${categoryId} | TraceId: ${traceId} | Index: ${validResultIndex}`);
        
        try {
            const [roomResponse, infoResponse] = await Promise.allSettled([
                axios.post(`${GATEWAY_URL}/hotelRoom`, roomPayload, {
                    headers: { 'Content-Type': 'application/json', 'X-API-KEY': GATEWAY_API_KEY },
                    timeout: 20000
                }),
                axios.post(`${GATEWAY_URL}/hotelInfo`, infoPayload, {
                    headers: { 'Content-Type': 'application/json', 'X-API-KEY': GATEWAY_API_KEY },
                    timeout: 20000
                })
            ]);

            const roomsData = roomResponse.status === 'fulfilled' ? roomResponse.value.data : null;
            const infoData = infoResponse.status === 'fulfilled' ? infoResponse.value.data : null;

            if (roomsData?.GetHotelRoomResult?.Error?.ErrorCode !== 0) {
                console.log(`[HotelDetails] Room fetch returned error:`, roomsData?.GetHotelRoomResult?.Error);
            }
            if (infoData?.HotelInfoResult?.Error?.ErrorCode !== 0) {
                console.log(`[HotelDetails] Info fetch returned error:`, infoData?.HotelInfoResult?.Error);
            }

            const hotelInfo = infoData?.HotelInfoResult?.HotelDetails || infoData?.HotelInfoResult?.HotelInfo || {};
            const rawRooms = roomsData?.GetHotelRoomResult?.HotelRoomsDetails || roomsData?.GetHotelRoomResult?.HotelRooms || [];

            console.log(`[HotelDetails] Summary for ${hotelId}: rooms=${rawRooms.length}, hotelName=${hotelInfo.HotelName || hotelFromSearch?.hotelName}`);

            // NEW: Only 404 if we literally have NO rooms to show.
            // If we have rooms but no hotel info, we use fallback metadata.
            if (rawRooms.length === 0) {
                console.warn(`[HotelDetails] 404 - No rooms available for ${hotelId}`);
                return res.status(404).json({ 
                    success: false, 
                    error: roomsData?.GetHotelRoomResult?.Error?.ErrorMessage || 'No rooms available for this hotel', 
                    details: { roomsError: roomsData?.GetHotelRoomResult?.Error, infoError: infoData?.HotelInfoResult?.Error }
                });
            }

            const hotelRooms = rawRooms.map((r: any) => {
                const priceValue = r.Price?.OfferedPrice || r.Price?.PublishedPrice || r.Price?.PublishedPriceRoundedOff || 0;
                const pricing = {
                    pricePerNight: nights > 0 ? priceValue / nights : priceValue,
                    totalPrice: priceValue,
                    currency: 'INR',
                    mealPlan: r.MealPlan || 'RO'
                };
                return {
                    roomTypeId: r.RoomIndex,
                    roomTypeName: r.RoomTypeName,
                    roomType: r.RoomTypeName,
                    description: r.RoomPromotion || r.RoomTypeName,
                    maxOccupancy: Number(guestsPerRoom) || 2,
                    hotelName: hotelInfo.HotelName || hotelFromSearch?.hotelName || 'Hotel',
                    imageUrl: hotelInfo.HotelPictures?.[0] || hotelFromSearch?.imageUrl || '',
                    amenities: r.Amenities || [],
                    pricePerNight: pricing.pricePerNight,
                    totalPrice: pricing.totalPrice,
                    currency: pricing.currency,
                    mealPlan: pricing.mealPlan,
                    pricing,
                    available: true,
                    _raw: r 
                };
            });

            res.json({
                success: true,
                hotelId,
                hotelName: hotelInfo.HotelName || hotelFromSearch?.hotelName || 'Hotel',
                address: hotelInfo.Address || hotelFromSearch?.address || '',
                description: hotelInfo.Description || `${hotelFromSearch?.hotelName || 'This hotel'} offers a comfortable stay at ${hotelFromSearch?.address || 'the heart of the city'}.`,
                imageUrls: hotelInfo.HotelPictures?.length > 0 ? hotelInfo.HotelPictures : (hotelFromSearch?.imageUrl ? [hotelFromSearch.imageUrl] : []),
                starRating: Number(hotelInfo.Rating?.split(' ')[0]) || hotelFromSearch?.starRating || 3,
                amenities: [{ category: 'General', items: hotelInfo.HotelFacilities?.length > 0 ? hotelInfo.HotelFacilities : (hotelFromSearch?.amenities || []) }],
                roomTypes: hotelRooms,
                cancellationPolicy: rawRooms[0]?.CancellationPolicy || "Policy terms apply.",
                traceId,
                searchId
            });
        } catch (innerError: any) {
            console.error('[HotelDetails] Inner failure:', innerError.message);
            res.status(500).json({ success: false, error: 'Failed to process hotel details' });
        }
    } catch (error: any) {
        console.error('[HotelDetails] Route failure:', error.message);
        res.status(500).json({ success: false, error: 'Internal server error in hotel details' });
    }
};

app.get('/api/agent/hotels/:hotelId', handleHotelDetails);

app.post('/api/agent/hotels/block-room', async (req: Request, res: Response) => {
    try {
        const { hotelId, selectedRoom, searchId, resultIndex, agentId, specialRequests } = req.body;
        const validResultIndex = (resultIndex !== undefined && resultIndex !== null)
            ? Math.max(1, Number(resultIndex))
            : Math.max(1, Number(selectedRoom?._raw?.ResultIndex || 1));
        
        if (!selectedRoom || !selectedRoom._raw) {
            return res.status(400).json({ success: false, error: 'Missing selected room details' });
        }

        // Restore TraceId from search session
        let traceId = '';
        let searchData: any = null;
        if (searchId) {
            const searchSnap = await db.collection('hotel_searches').doc(searchId).get();
            if (searchSnap.exists) {
                searchData = searchSnap.data();
                traceId = getHotelSearchContext(searchData).traceId;
            }
        }

        if (!traceId) {
            return res.status(400).json({ success: false, error: 'Valid search session (TraceId) not found. Please search again.' });
        }

        const rawRoom = cloneJson(selectedRoom._raw);
        const blockId = `BLOCK_${Date.now()}`;
        const bookingRef = `HTL_${Date.now().toString().slice(-8)}`;
        const baseAmount =
            selectedRoom?.totalPrice ??
            selectedRoom?.pricing?.totalPrice ??
            rawRoom?.Price?.PublishedPriceRoundedOff ??
            rawRoom?.Price?.PublishedPrice ??
            rawRoom?.Price?.OfferedPriceRoundedOff ??
            rawRoom?.Price?.OfferedPrice ??
            0;
        const convenienceFee = 299;
        const grandTotal = Number(baseAmount) + convenienceFee;

        const tboPreBookRequest = {
            ResultIndex: validResultIndex,
            HotelCode: hotelId,
            HotelName: selectedRoom.hotelName || 'Hotel',
            GuestNationality: 'IN',
            NoOfRooms: 1,
            ClientReferenceNumber: `REF_${blockId}`,
            IsVoucherBooking: true,
            HotelRoomsDetails: [rawRoom],
            TraceId: traceId
        };

        console.log(`[HotelBlock] Calling TBO PreBook for ${hotelId}`, JSON.stringify(tboPreBookRequest));

        const response = await axios.post(`${GATEWAY_URL}/blockRoom`, tboPreBookRequest, {
            headers: { 'Content-Type': 'application/json', 'X-API-KEY': GATEWAY_API_KEY },
            timeout: 60000
        });

        const blockResult = response.data?.BlockRoomResult || response.data;
        const blockError = blockResult?.Error || response.data?.Error;
        
        if (blockError?.ErrorCode !== 0 && blockError?.ErrorMessage) {
            return res.status(400).json({ 
                success: false, 
                error: blockError.ErrorMessage,
                details: blockError
            });
        }

        // Store block info as a DRAFT booking in Firestore for payment process
        await db.collection('hotel_bookings').doc(blockId).set({
            bookingId: blockId,
            bookingRef,
            agentId: agentId || 'AGENT_PROD_1',
            hotelId,
            hotelName: selectedRoom.hotelName,
            room: selectedRoom,
            providerRoom: rawRoom,
            searchId,
            traceId,
            resultIndex,
            baseAmount,
            convenienceFee,
            grandTotal,
            specialRequests: specialRequests || '',
            checkIn: searchData?.checkIn || null,
            checkOut: searchData?.checkOut || null,
            requestPayload: tboPreBookRequest,
            tboResponse: response.data,
            status: 'BLOCKED',
            createdAt: new Date().toISOString(),
            expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString()
        });

        res.json({
            success: true,
            status: 'SUCCESS',
            blockId,
            bookingId: blockId,
            bookingRef,
            baseAmount,
            convenienceFee,
            grandTotal,
            expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString()
        });
    } catch (error: any) {
        console.error('Hotel block-room error:', error.response?.data || error.message);
        res.status(500).json({ 
            success: false, 
            error: 'Failed to block room with provider',
            details: error.response?.data || error.message
        });
    }
});

app.post('/api/agent/hotels/confirm-booking', async (req: Request, res: Response) => {
    try {
        const { bookingId, guests, agentId } = req.body;
        
        // bookingId here is the result of the block-room call (our blockId)
        const blockSnap = await db.collection('hotel_bookings').doc(bookingId).get();
        if (!blockSnap.exists) {
            return res.status(404).json({ success: false, error: 'Booking reference (block) not found' });
        }

        const blockData = blockSnap.data();
        
        // Security Check: Status must be PAID (after Wallet/Razorpay) before we book with TBO
        if (blockData?.status !== 'PAID') {
            return res.status(403).json({ success: false, error: 'Payment not verified. Please complete payment before confirming.' });
        }

        const { traceId, resultIndex, hotelId, room, providerRoom } = blockData!;
        const validResultIndex = (resultIndex !== undefined && resultIndex !== null) ? Math.max(1, Number(resultIndex)) : 1;
        const baseRoom = cloneJson(providerRoom || room?._raw);

        if (!baseRoom) {
            return res.status(400).json({ success: false, error: 'Stored room payload missing. Please select the room again.' });
        }

        const sanitizedGuests = (guests || []).map((guest: any) =>
            sanitizeHotelGuest({
                ...guest,
                type: guest.isChild ? 'Child' : (guest.type || 'Adult')
            })
        );

        const roomPassengers = sanitizedGuests.map((g: any, idx: number) => ({
            Title: g.title,
            FirstName: g.firstName,
            LastName: g.lastName,
            PaxType: g.type === 'Child' ? 2 : 1,
            Age: g.age || (g.type === 'Child' ? 8 : 30),
            LeadPassenger: idx === 0,
            Phoneno: g.phone || '',
            Email: g.email || ''
        }));

        const providerRoomForBook = {
            ...baseRoom,
            HotelPassenger: roomPassengers
        };

        const tboBookRequest = {
            ResultIndex: validResultIndex,
            HotelCode: hotelId,
            HotelName: room.hotelName || 'Hotel',
            GuestNationality: 'IN',
            NoOfRooms: 1,
            ClientReferenceNumber: `HTL_${Date.now()}`,
            IsVoucherBooking: true,
            HotelRoomsDetails: [providerRoomForBook],
            TraceId: traceId
        };

        console.log(`[HotelBook] Calling TBO Book for ${hotelId}`, JSON.stringify(tboBookRequest));

        const response = await axios.post(`${GATEWAY_URL}/bookHotel`, tboBookRequest, {
            headers: { 'Content-Type': 'application/json', 'X-API-KEY': GATEWAY_API_KEY },
            timeout: 90000 // Booking can take a while
        });

        const bookResult = response.data?.BookResult || response.data;
        const bookError = bookResult?.Error || response.data?.Error;

        if (bookError?.ErrorCode !== 0) {
            const errorMsg = bookError?.ErrorMessage || 'Booking failed with provider';
            return res.status(400).json({ 
                success: false, 
                error: errorMsg,
                details: response.data
            });
        }
        const confirmationNo = bookResult.ConfirmationNo || bookResult.BookingId || `ITM${Date.now()}`;

        // Unified Log
        await logBookingTransaction({
            agentId: agentId || 'UNKNOWN',
            type: 'HOTEL',
            action: 'CONFIRM',
            request: tboBookRequest,
            response: response.data,
            traceId,
            status: 'SUCCESS'
        });

        // Update the existing booking document in hotel_bookings
        await db.collection('hotel_bookings').doc(bookingId).update({
            confirmationNo,
            tboBookingId: bookResult.BookingId,
            guests,
            status: 'CONFIRMED',
            agentId: agentId || 'SYSTEM',
            tboResponse: response.data,
            updatedAt: new Date().toISOString()
        });

        res.json({
            success: true,
            status: 'SUCCESS',
            bookingId, // Keep using the same ID for consistency
            confirmationNo,
        });
    } catch (error: any) {
        console.error('Hotel confirm-booking error:', error.response?.data || error.message);
        res.status(500).json({ 
            success: false, 
            error: 'Internal server error during booking confirmation',
            details: error.response?.data || error.message
        });

        // Error Log
        await logBookingTransaction({
            agentId: req.body.agentId || 'UNKNOWN',
            type: 'HOTEL',
            action: 'CONFIRM_ERROR',
            request: req.body,
            response: error.response?.data,
            error: error.message,
            status: 'ERROR'
        });
    }
});

app.get('/api/agent/hotels/booking/:bookingId', async (req: Request, res: Response) => {
    try {
        const bookingId = req.params.bookingId as string;
        const bookingSnap = await db.collection('hotel_bookings').doc(bookingId).get();
        if (!bookingSnap.exists) {
            return res.status(404).json({ success: false, error: 'Booking not found' });
        }
        res.json({ success: true, booking: { id: bookingSnap.id, ...bookingSnap.data() } });
    } catch (error: any) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.get('/api/agent/flights/booking/:bookingId', async (req: Request, res: Response) => {
    try {
        const bookingId = req.params.bookingId as string;
        const bookingSnap = await db.collection('flight_bookings').doc(bookingId).get();
        if (!bookingSnap.exists) {
            return res.status(404).json({ success: false, error: 'Booking not found' });
        }
        res.json({ success: true, booking: { id: bookingSnap.id, ...bookingSnap.data() } });
    } catch (error: any) {
        res.status(500).json({ success: false, error: error.message });
    }
});


// --- Helper Functions for TBO Filters ---
function extractFilters(flights: any[]) {
    if (!flights || flights.length === 0) return { airlines: [], priceRange: { min: 0, max: 0 } };
    
    // TBO returns results as an array of arrays for domestic round trips [ [outbound], [inbound] ]
    const flatFlights = Array.isArray(flights[0]) ? flights.flat() : flights;
    
    const airlineNames = Array.from(new Set(flatFlights.map((f: any) =>
        f.Segments?.[0]?.[0]?.Airline?.AirlineName || f.AirlineName || f.airline || 'Unknown'
    )));
    const prices = flatFlights.map((f: any) => f.Fare?.PublishedFare || f.Price?.PublishedPrice || f.totalPrice || 0);
    return {
        airlines: airlineNames,
        priceRange: {
            min: prices.length > 0 ? Math.min(...prices) : 0,
            max: prices.length > 0 ? Math.max(...prices) : 0
        }
    };
}

function extractHotelFilters(hotels: any[]) {
    if (!hotels) return { starRatings: [], priceRange: { min: 0, max: 0 } };
    const ratings = Array.from(new Set(hotels.map(h => h.StarRating || h.starRating || 0)));
    const prices = hotels.map(h => h.Price?.PublishedPriceRoundedOff || h.Price?.PublishedPrice || h.totalPrice || 0);
    return {
        starRatings: ratings,
        priceRange: {
            min: Math.min(...prices),
            max: Math.max(...prices)
        }
    };
}

const tboProxyMap = [
    // Flights (Search & Pricing)
    '/searchFlights',
    '/fareRule',
    '/fareQuote',
    '/ssr',
    '/priceRbd',
    '/getCalendarFare',
    '/updateCalendarFareOfDay',
    '/getCancellationCharges',
    // Flights (Booking)
    '/bookFlight',
    '/ticketFlight',
    '/getBookingDetails',
    '/sendChangeRequest',
    '/getChangeRequestStatus',
    '/releasePnrRequest',
    // Hotels
    '/searchHotels',
    '/hotelRoom',
    '/hotelInfo',
    '/hotelDetails',
    '/blockRoom',
    '/bookHotel'
];

tboProxyMap.forEach(endpoint => {
    app.post(`/api/v1/tbo${endpoint}`, async (req: Request, res: Response) => {
        try {
            if (!GATEWAY_API_KEY) {
                console.error("GATEWAY_API_KEY is not defined in the server environment variables.");
                return res.status(500).json({ error: "Internal Server Error: Missing Gateway Configuration" });
            }

            const response = await axios.post(`${GATEWAY_URL}${endpoint}`, req.body, {
                headers: {
                    'Content-Type': 'application/json',
                    'X-API-KEY': GATEWAY_API_KEY
                }
            });

            // If the Gateway returned cache headers, we can forward them
            if (response.headers['x-cache']) {
                res.setHeader('X-Cache', response.headers['x-cache']);
            }

            res.status(response.status).json(response.data);
        } catch (error: any) {
            console.error(`TBO Proxy Error on ${endpoint}:`, error.message);
            if (error.response) {
                res.status(error.response.status).json(error.response.data);
            } else {
                res.status(502).json({ error: "Bad Gateway: Failed to reach the OTA API Gateway", details: error.message });
            }
        }
    });
});



// --- Vite Middleware & Static Serving ---
async function startServer() {
    // If we have a compiled dist folder, we treat the environment as production
    const isProd = process.env.NODE_ENV === 'production' || fs.existsSync(path.resolve('dist', 'index.html'));

    if (!isProd) {
        const vite = await createViteServer({
            server: { middlewareMode: true },
            appType: 'spa',
        });
        app.use(vite.middlewares);
    } else {
        // Serve static files in production
        app.use(express.static('dist'));

/**
 * 🛠️ TBO GATEWAY MIDDLEWARE (Diagnostic & Reference)
 * --------------------------------------------------
 * Copy the code below into 'tbo-middleware/server.js' on the Gateway VM.
 * This ensures the VM proxies the new HotelRoom and HotelInfo endpoints.
 * 
 * const express = require('express');
 * const axios = require('axios');
 * require('dotenv').config();
 * const app = express();
 * app.use(express.json());
 * 
 * const TBO_API_BASE = 'http://api.tbotechnology.in/HotelAPI/HotelService.svc/rest';
 * const TBO_CREDENTIALS = {
 *   ClientId: process.env.TBO_CLIENT_ID,
 *   UserName: process.env.TBO_USERNAME,
 *   Password: process.env.TBO_PASSWORD,
 *   EndUserIp: process.env.END_USER_IP
 * };
 * 
 * app.use((req, res, next) => {
 *   const apiKey = req.headers['x-api-key'] || req.headers['x-api-key'];
 *   if (apiKey !== process.env.GATEWAY_API_KEY) return res.status(401).json({ error: 'Unauthorized' });
 *   next();
 * });
 * 
 * // Proxy Mappings
 * const routes = {
 *   '/searchHotels': '/GetHotelResult',
 *   '/hotelInfo': '/GetHotelInfo',
 *   '/hotelRoom': '/GetHotelRoom',
 *   '/hotelDetails': '/HotelDetails',
 *   '/blockRoom': '/BlockRoom',
 *   '/bookHotel': '/BookHotel'
 * };
 * 
 * Object.entries(routes).forEach(([path, tboPath]) => {
 *   app.post(path, async (req, res) => {
 *     try {
 *       const response = await axios.post(`${TBO_API_BASE}${tboPath}`, { ...req.body, ...TBO_CREDENTIALS });
 *       res.json(response.data);
 *     } catch (e) { res.status(500).json({ error: e.message }); }
 *   });
 * });
 * 
 * app.listen(4000, () => console.log('TBO Gateway v1.1 Running on port 4000'));
 */

        // SPA Catch-all: Send index.html for any unhandled routes
        app.use((req: Request, res: Response) => {
            res.sendFile(path.resolve('dist', 'index.html'));
        });
    }

    app.listen(PORT, '0.0.0.0', () => {
        console.log(`Server running on http://0.0.0.0:${PORT} (Production: ${isProd})`);
    });
}

startServer();
