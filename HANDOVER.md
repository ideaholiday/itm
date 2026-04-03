# Project Handover & Deployment Guide: Idea Tour Maker 1.0

This document summarizes the essential information required to build, deploy, and manage the **Idea Tour Maker 1.0** platform on Google Cloud and Firebase.

## 1. Project Identity
- **Project Name:** Idea Tour Maker 1.0
- **Google Cloud Project ID:** `ideaholidaytourmaker`
- **Project Number:** `468639922528`
- **Primary Region:** `asia-southeast1` (Singapore)
- **Deployment Target:** Google Cloud Run (Main App) & Firebase Functions (Serverless)

## 2. Technical Stack
- **Frontend:** React 19 (Vite)
- **Backend:** Node.js / Express.js (Monolith on Cloud Run)
- **Serverless:** Firebase Functions (Node.js 20)
- **Database:** Google Firestore (Native Mode)
- **Auth:** Firebase Authentication
- **Storage:** Firebase Storage
- **AI:** Google Gemini API

## 3. Build & Development
### Local Setup
```bash
npm install
cp .env.example .env # Fill in secrets
npm run dev
```

### Build Process
The project uses a unified build command:
```bash
npm run build
```
This generates the static assets in the `dist/` directory, which the Express server (`server.ts`) serves in production mode.

## 4. Deployment Strategy

### Main Application (Cloud Run)
The application is containerized and runs on Cloud Run.
- **Port:** 8080 (Cloud Run Default) / 3000 (AI Studio Environment)
- **Runtime:** Node.js 20+
- **Command:** `npm start` (runs `node server.ts`)
- **Note:** Ensure the `PORT` environment variable is set correctly in the Cloud Run configuration.

### Firebase Functions
Used for background tasks (Payments, Emails).
```bash
cd functions
npm install
firebase deploy --only functions
```

## 5. Required Environment Variables
Ensure these are set in the Cloud Run service configuration and Firebase Functions config:

| Key | Purpose |
|-----|---------|
| `GEMINI_API_KEY` | AI Itinerary Generation |
| `RAZORPAY_KEY_ID` | Payment Integration (Public) |
| `RAZORPAY_KEY_SECRET` | Payment Integration (Secret) |
| `GMAIL_CLIENT_ID` | Email Service OAuth2 |
| `GMAIL_CLIENT_SECRET` | Email Service OAuth2 |
| `GMAIL_REFRESH_TOKEN` | Email Service OAuth2 |
| `VITE_GOOGLE_MAPS_API_KEY` | Maps & Location Services |

## 6. Management & Monitoring
- **Logs:** Viewable via Google Cloud Logging (Log Explorer) for the `idea-tour-maker` service.
- **Database:** Managed via Firebase Console (Firestore tab).
- **Authentication:** User management via Firebase Auth console.
- **Performance:** Cloud Run metrics for CPU/Memory utilization.

## 7. Critical Configurations
- **CORS:** Configured in `server.ts` to allow requests from the app's domains.
- **Port Binding:** The server MUST bind to `0.0.0.0:3000`.
- **Firebase Admin:** Uses default credentials when running on Google Cloud infrastructure.
