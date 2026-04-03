

import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore, initializeFirestore } from 'firebase/firestore';
import { getFunctions } from 'firebase/functions';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || ""
};

// 1. Singleton Initialization
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

// 2. Log Configuration for Debugging
console.log(`[Firebase] Initialized. Project ID: ${firebaseConfig.projectId}`);

// 3. Auth
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

// 4. Firestore (Native Mode, No Persistence)
// We use initializeFirestore to ensure settings are applied before any read/write
const db = initializeFirestore(app, {
    experimentalForceLongPolling: true // Ensures better connectivity through corporate firewalls
});

// 5. Functions
export const functions = getFunctions(app);

export { db };
