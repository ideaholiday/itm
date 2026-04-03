import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

// Validate frontend environment variables
const googleMapsKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
if (!googleMapsKey) {
  console.warn(
    "NOTICE: VITE_GOOGLE_MAPS_API_KEY is not set. Google Maps features (Autocomplete, Distance Matrix) will be disabled. " +
    "To fix this, add VITE_GOOGLE_MAPS_API_KEY to your environment variables in the platform settings."
  );
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);