# External & Cloud Services

The following external and cloud services are utilized within the project:

## Cloud Infrastructure
- **Google Cloud Run**: The primary compute platform hosting the Express.js backend and serving the Vite React frontend.
- **Firebase Authentication**: Manages identity and access, supporting Email/Password and Google OAuth logins.
- **Firebase Firestore**: The central NoSQL database storing user data, itineraries, destinations, and system configurations.
- **Firebase Storage**: Object storage reserved for user uploads, PDFs, and media assets.
- **Firebase Functions**: Serverless environment for asynchronous tasks, webhook handling, and email dispatch.

## Third-Party APIs
- **Google Gemini API**: AI engine used to generate dynamic and intelligent travel itineraries.
- **Razorpay**: Payment gateway integration for handling B2B transactions and subscriptions.
- **Google Maps API**: Serves location data, interactive maps, and geographic calculations.
- **Gmail (OAuth2)**: Integrated via Nodemailer to send transactional emails, confirmations, and alerts.
