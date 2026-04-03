#!/bin/bash

echo "🚀 Starting Full Deployment for Idea Tour Maker 1.0..."
echo "Using Project ID: ideaholidaytourmaker | Region: asia-southeast1"
echo "------------------------------------------------------------"

# 1. Install & Build Frontend/Backend
echo "📦 1/3: Installing Main Dependencies & Building Frontend..."
npm install
npm run build

# 2. Deploy to Cloud Run (Main App)
echo "🌩️  2/3: Deploying Main Application to Google Cloud Run..."
gcloud run deploy idea-tour-maker \
  --source . \
  --project ideaholidaytourmaker \
  --region asia-southeast1 \
  --allow-unauthenticated

# 3. Deploy to Firebase (Functions)
echo "🔥 3/3: Deploying Firebase Functions..."
if [ -d "functions" ]; then
    cd functions
    npm install
    cd ..
    firebase deploy --only functions --project ideaholidaytourmaker
else
    echo "❌ Error: 'functions' directory missing!"
    exit 1
fi

echo "✅ Deployment Process Completed!"
