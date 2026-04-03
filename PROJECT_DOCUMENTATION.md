# Idea Tour Maker 1.0

## Overview
Idea Tour Maker 1.0 is a comprehensive, enterprise-grade B2B Travel SaaS platform developed specifically for Idea Holiday Pvt Ltd. The application streamlines operations for travel agencies, operators, and staff by unifying destination management, itinerary generation, and quote calculation into a single, cohesive ecosystem. It leverages modern web technologies and artificial intelligence to automate and enhance the creation of curated travel proposals.

## Purpose and Use Cases
The fundamental problem Idea Tour Maker solves is the fragmented and time-consuming process of manually designing, pricing, and distributing client travel itineraries. 

**Intended Use Cases:**
- **Dynamic Itinerary Building:** Agents can quickly compile sightseeing locations, transfers, and activities into structured day-wise plans.
- **AI-Powered Generation:** Users can leverage Google Gemini AI to auto-generate engaging, logical travel routes and descriptions.
- **Multi-tenant Role Access:** A strict 4-tier system (Admin, Staff, Agent, Operator) ensures that each user safely accesses only the data and pricing tiers relevant to them.
- **Quote Exporting:** One-click generation of professional PDF proposals and Excel breakdowns directly from the browser application.
- **Business Operations:** Tracks agency wallet balances, payments, credit limits, and operator inventory assignments.

## Technology Stack
- **Languages:** TypeScript, plain JavaScript, HTML5, CSS3
- **Frontend Framework:** React 19
- **Build Tool:** Vite
- **Styling & UI:** Tailwind CSS, Framer Motion (animations), Lucide React (icons)
- **Backend Server:** Node.js, Express.js
- **Cloud Infrastructure & BaaS:** Google Cloud Run, Firebase (Firestore Native Mode, Authentication, Storage, Serverless Functions)
- **APIs & Integrations:** Google Gemini API (`@google/genai`), Google Maps API, Razorpay Payment Gateway
- **Document Generation:** jsPDF, jspdf-autotable, html2canvas (PDFs); ExcelJS (Spreadsheets)
- **Utilities:** Axios (Networking), Tesseract.js (Optical Character Recognition), Nodemailer (Email Delivery)

## Architecture
The application is built on a hybrid monolithic-serverless architecture designed for scalability and rapid iteration:

1. **Unified Application Container:** The core application operates as a single Node.js/Express.js instance deployed to **Google Cloud Run**. This server serves the static Vite-bundled React frontend while functioning as an API gateway for specific non-serverless requests.
2. **Real-time Database:** The client-side application connects directly to **Firebase Firestore** via the Firebase SDK, allowing for real-time document synchronization and utilizing Firestore Security Rules for role-based authorization.
3. **Serverless Microservices:** Long-running, secure, or background operational tasks—such as sending itinerary emails or processing Razorpay webhooks—are decoupled and handled seamlessly by **Firebase Cloud Functions**.
4. **Client-side Processing:** Intensive tasks like converting DOM nodes to images (`html2canvas`) and formatting extensive PDFs (`jsPDF`) are offloaded completely to the client's browser, significantly reducing backend resource consumption.

## Project Structure
- `/src/` - Contains all frontend React components, context providers, and hooks.
  - `/components/` - Reusable UI elements (Modals, Form inputs, layout wrappers).
  - `/pages/` - Core application views separated logically by role (e.g., Admin Dashboard, Agent Tour Wizard).
  - `/services/` - Dedicated API abstraction files communicating with Firebase, Gemini, etc.
- `/functions/` - The isolated Node.js environment strictly for Firebase Cloud Functions (emails, payment triggers).
- `/tbo-middleware/` - Integration logic for interfacing with TBO (Travel Boutique Online) holistic APIs.
- `server.ts` - The primary Express server entry point handling requests on Google Cloud Run.
- `types.ts` - The central repository for all project-wide TypeScript interfaces and enums (e.g., `Traveler`, `Quote`, `UserRole`).
- `vite.config.ts` - Build configuration mapping and optimization rules for the frontend.

## Key Components
- **`App.tsx`**: The main entry point for the React application, responsible for initializing routing (`react-router-dom`) and enforcing global authentication guardrails.
- **Tour Wizard (`ItineraryBuilder.tsx`)**: The flagship feature component guiding agents through a multi-step progressive form to design tours, auto-calculate dynamic pricing factors, and output final documents.
- **Firebase Services (`firebase.ts`, `firebaseAdmin.ts`)**: Initializes the connection to the Google Cloud backend, handling OAuth state and database references.
- **Gemini Service (`geminiService.ts`)**: Extracts AI capabilities by formatting customized prompts with parameters like destination, traveler count, and trip duration to intelligently generate JSON-structured day-wise itineraries.
- **Visiting Card Scanner (`VisitingCardScannerModal.tsx`)**: Utilizes `Tesseract.js` and Gemini to perform OCR on uploaded business cards and parse the extracted text into structured CRM contact inputs.

## Logic and Workflow
1. **Authentication Flow:** Users log in via Firebase Auth. Upon authentication, a global context provider fetches their Firestore profile, determining their `UserRole` and hydrating the interface with their specific permissions and brand settings.
2. **Itinerary Creation Flow:**
   - **Input:** An agent selects a destination, travel dates, and passenger demographics.
   - **Generation:** The application references the Firestore catalog for activities and transfers; alternatively, it pings the Gemini API to formulate a custom plan.
   - **Customization:** Agents utilize drag-and-drop mechanics (HTML5 Drag events) to reorder services across days.
   - **Pricing:** The UI aggressively recalculates sub-totals by referencing company markups, agent specific markups, vehicle types, and real-time adult/child catalog costs.
   - **Export:** Generating a PDF triggers an async pre-load of required remote images into base64 via a canvas element, before injecting the final array table into `jsPDF`.
3. **Booking & Commerce Flow:** Once a generated Quote is approved by a client, the status is updated to `CONFIRMED`. Triggers update wallet balances, record payments via Razorpay, and assign Operators to fulfill the inventory.

## Setup and Installation
**Prerequisites:** Node.js (v18+), Firebase CLI (`npm install -g firebase-tools`), Google Cloud SDK.

1. **Clone & Install:**
   ```bash
   npm install
   cd functions && npm install
   ```
2. **Environment Configuration:**
   Create a `.env` file at the root directory matching the variables outlined in the Configuration section.
3. **Local Development (Frontend & API):**
   ```bash
   npm run dev
   ```
4. **Production Build:**
   ```bash
   npm run build
   ```

## Configuration
The project is strictly dependent on the following environment variables defining the API landscape (`.env`):
- `GEMINI_API_KEY`: Authentication for Google AI Studio / Gemini logic.
- `VITE_RAZORPAY_KEY_ID` & `RAZORPAY_KEY_SECRET`: Live keys for processing B2B payments.
- `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN`: Standard OAuth2 tokens granting Nodemailer permission to relay system emails.
- `VITE_GOOGLE_MAPS_API_KEY`: API key for rendering interactive maps and distance matrix calculations.

## Features
- **Intelligent Tour Builder:** Multi-step wizard providing drag-and-drop itinerary creation.
- **AI Integration:** Seamless optical character recognition (OCR) and travel path generation relying on Google Gemini.
- **White-label Branding:** Agents can customize the system and exported PDFs with their proprietary agency logos, themes, and contact information.
- **Live Profitability Engine:** Instantly calculates gross cost, margin, agent markups, GST, and final consumer price on-the-fly as services are edited.
- **Native PDF & Excel Delivery:** Rich proposals exported directly in the browser completely negating backend server memory limitations.
- **Robust Access Control:** Finely tuned permissions isolating sensitive net-costs from Operators while granting Admins holistic platform oversight.

## Technical Details
- **Drag-and-Drop Reordering:** Relies on native React HTML5 event handlers (`onDragStart`, `onDrop`) over external libraries to minimize bundle size. Data tracking uses standard index mutation within the global state array.
- **Media Transcoding for jsPDF:** Because `jsPDF` cannot inherently bypass standard cross-origin resource sharing (CORS) rules for dynamically rendered external bucket imagery, the project constructs invisible parallel HTML `<canvas>` elements to fetch, draw, and extract `data:image/jpeg;base64` byte strings immediately before injecting them into the PDF memory blob.
- **NoSQL Relationships:** Uses standard document reference IDs to link collections together (e.g., `activities` collection referencing documents generated in the `destinations` collection), performing manual client-side mapping for instantaneous UI updates instead of complex server-side joins.
