# Environment Variables

The project relies on several environment variables to function correctly. Ensure these are securely configured in your local `.env` file for development, and injected into your deployment environments (Cloud Run and Firebase Functions) for production.

| Variable Name | Description | Where to Configure |
|---------------|-------------|--------------------|
| `GEMINI_API_KEY` | Google Gemini API Key for AI itinerary generation | Cloud Run / Local `.env` |
| `VITE_RAZORPAY_KEY_ID` | Razorpay Public Key used explicitly by Vite frontend | Local `.env` / Vite Build process |
| `RAZORPAY_KEY_ID` | Razorpay Public Key for backend validation | Cloud Run / Firebase Functions |
| `RAZORPAY_KEY_SECRET` | Razorpay Secret Key for backend operations | Cloud Run / Firebase Functions |
| `RAZORPAY_WEBHOOK_SECRET` | Secret used to validate incoming Razorpay webhooks | Cloud Run / Firebase Functions |
| `GMAIL_CLIENT_ID` | Google OAuth Client ID required for Nodemailer | Cloud Run / Firebase Functions |
| `GMAIL_CLIENT_SECRET` | Google OAuth Client Secret for Nodemailer | Cloud Run / Firebase Functions |
| `GMAIL_REFRESH_TOKEN` | Google OAuth Refresh Token for Nodemailer | Cloud Run / Firebase Functions |
| `VITE_GOOGLE_MAPS_API_KEY`| Google Maps API Key used by the frontend | Local `.env` / Vite Build process |

*Note: For Firebase functions, managing these variables via Google Cloud Secret Manager or `firebase functions:config:set` is highly recommended.*
