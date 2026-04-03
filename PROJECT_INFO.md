# Project Information: Idea Tour Maker 1.0

This document provides a comprehensive overview of the project's architecture, configuration, and deployment details to assist developers and agents in understanding and maintaining the platform.

## 1. General Project Details
- **Project Name:** Idea Tour Maker 1.0
- **Description:** A comprehensive B2B Travel SaaS platform for Idea Holiday Pvt Ltd. It features a 4-tier role system (Admin, Staff, Agent, Operator) with strict privacy controls and AI-powered itinerary generation.
- **Version:** 1.0.0
- **Primary Contact:** info@ideaholiday.com

## 2. Architecture Overview

### Frontend
- **Framework:** React 19 (Vite)
- **Styling:** Tailwind CSS (Utility-first)
- **Animations:** Framer Motion / Motion
- **Icons:** Lucide React
- **State Management:** React Context API (Auth, etc.)
- **Routing:** React Router DOM v7

### Backend
- **Server:** Express.js (Node.js)
- **Runtime:** Cloud Run (Port 3000)
- **Serverless Logic:** Firebase Functions
- **AI Integration:** Google Gemini API (`@google/genai`)
- **PDF Generation:** jsPDF, html2canvas
- **Excel Export:** ExcelJS

## 3. Infrastructure & Services

### Firebase Configuration
- **Project ID:** `ideaholidaytourmaker`
- **Project Number (Sender ID):** `468639922528`
- **App ID:** `1:468639922528:web:e1d86abd4ff170f1338605`
- **Measurement ID:** `G-6GN21V2W4J`
- **Region:** `asia-southeast1` (Recommended for consistency)
- **Services Used:**
  - **Firestore:** Database (Native Mode)
  - **Authentication:** Firebase Auth (Email/Password & Google Provider)
  - **Storage:** Firebase Storage (`ideaholidaytourmaker.firebasestorage.app`)
  - **Functions:** Backend logic for payments and emails.

### Cloud Run (Main App)
- **Service Name:** `idea-tour-maker`
- **Region:** `asia-southeast1`
- **Port:** 3000 (Mandatory for the environment)
- **Environment:** Node.js (ES Modules)

### Payment Integration
- **Provider:** Razorpay
- **Key ID:** Configured via environment variables
- **Webhook Secret:** Configured via environment variables

### Communication
- **Email:** Nodemailer with Gmail OAuth2
- **Notifications:** In-app notifications via Firestore

## 4. Environment Variables (.env)
The following variables are required for full functionality:

| Variable | Description | Source |
|----------|-------------|--------|
| `GEMINI_API_KEY` | Google Gemini API Key | Google AI Studio |
| `VITE_RAZORPAY_KEY_ID` | Razorpay Public Key | Razorpay Dashboard |
| `RAZORPAY_KEY_SECRET` | Razorpay Secret Key | Razorpay Dashboard |
| `GMAIL_CLIENT_ID` | Google OAuth Client ID | Google Cloud Console |
| `GMAIL_CLIENT_SECRET` | Google OAuth Client Secret | Google Cloud Console |
| `GMAIL_REFRESH_TOKEN` | Google OAuth Refresh Token | Google OAuth Playground |
| `VITE_GOOGLE_MAPS_API_KEY`| Google Maps API Key | Google Cloud Console |

## 5. Deployment Guide

### Prerequisites
1.  **Node.js:** v18+ 
2.  **Firebase CLI:** `npm install -g firebase-tools`
3.  **Google Cloud SDK:** Installed and authenticated.

### Authentication (If Required)
If you encounter authentication or permission errors during deployment, you must re-authenticate your terminal via the browser. Run these commands:
- **Google Cloud:** `gcloud auth login` (Opens a browser window. If that fails, use `gcloud auth login --no-launch-browser` and click the generated link).
- **Firebase:** `firebase login --reauth` (Opens a browser. If it fails, use `firebase login --reauth --no-localhost`).

### Build & Start
```bash
# Install dependencies
npm install

# Build the frontend
npm run build

# Start the production server
npm start
```

### Deploying to Cloud Run
The application is configured to run on port 3000. Ensure the Cloud Run service is deployed to the `asia-southeast1` region to match the existing infrastructure.

### Firebase Functions Deployment
```bash
cd functions
npm install
firebase deploy --only functions
```

## 6. Project Structure
- `/src`: Frontend React components and logic.
- `/server.ts`: Main Express server entry point.
- `/services`: API clients and service logic (Firebase, Gemini, etc.).
- `/components`: Reusable UI components.
- `/pages`: Page-level components organized by role (Admin, Agent, etc.).
- `/types.ts`: Global TypeScript definitions.
