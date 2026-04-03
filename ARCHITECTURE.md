# Architecture

This document describes the high-level architecture of Idea Tour Maker 1.0.

## Frontend
- **Framework:** React 19 built with Vite
- **Styling:** Tailwind CSS (utility-first approach)
- **State & Routing:** React Context API for state management, React Router DOM v7 for client-side routing
- **Animations & Icons:** Framer Motion / Motion for dynamic UI animations, Lucide React for iconography

## Backend
- **Server:** Express.js (Node.js) acting as a unified API server and static file server (for the frontend build in production).
- **Serverless Logic:** Firebase Functions are used for isolated background tasks, webhooks (e.g., payment processing), and email handling.

## APIs & Integrations
- **AI Integration:** Google Gemini API (`@google/genai`) to power the automated itinerary generation.
- **Payment Gateway:** Razorpay for secure payment and transaction processing.
- **Mapping:** Google Maps API for geocoding, mapping, and location-based services.

## Database
- **Primary Database:** Firebase Firestore (Native Mode) offering real-time NoSQL data storage.

## Cloud Services
- **Google Cloud Run:** Hosts the main Express application container, providing scalable and managed execution.
- **Firebase Auth:** Handles user authentication (supporting both Email/Password and Google OAuth providers).
- **Firebase Storage:** Used as an object storage solution for user-uploaded media and dynamically generated assets.
- **Firebase Functions:** Provides serverless execution for specialized backend features.
