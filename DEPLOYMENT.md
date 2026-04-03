# Deployment Configuration

## Required Services
To deploy this project successfully, the following infrastructure services must be provisioned:
- **Google Cloud Run**: To host the primary Node.js Express server container (running on port `3000`).
- **Firebase**: A Firebase project is required with the following services enabled:
  - Firestore Database
  - Firebase Authentication
  - Firebase Storage
  - Firebase Functions

## Region Configuration
- **Cloud Run Region**: `asia-southeast1`
- **Firebase Project Region**: `asia-southeast1` (It is recommended to keep both Cloud Run and Firebase in the same region for optimal latency and consistency).

## Environment Setup
Prior to deployment, ensure all required environment variables are configured. Refer to `ENVIRONMENT.md` for a complete list of necessary API keys, database credentials, and secrets.
- For **Cloud Run**, set the variables in the Cloud Run service configuration or via Secret Manager.
- For **Firebase Functions**, configure secrets using `firebase functions:config:set` or Google Cloud Secret Manager.

## Deployment Steps
1. **Prepare the Application**:
   Ensure all dependencies are installed using `npm install`.

2. **Frontend Build**:
   Run `npm run build` to compile the React frontend into static assets located in the `dist` directory.

3. **Cloud Run Deployment**:
   Containerize the application (using the provided `.dockerignore` and Dockerfile if present, or Google Cloud Buildpacks) and deploy it to Google Cloud Run. The service must be configured to listen on port `3000`.

4. **Firebase Functions Deployment**:
   Navigate to the `functions` directory, run `npm install` to install backend dependencies, and deploy the functions using the Firebase CLI:
   ```bash
   firebase deploy --only functions
   ```
