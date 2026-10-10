/**
 * Firebase Client Configuration Template for MemoraXR
 * 
 * Instructions:
 * 1. Create a Firebase project at https://console.firebase.google.com/
 * 2. Enable Firestore Database and Firebase Authentication (Email/Password).
 * 3. Copy your Web App config values into your local .env file.
 */

const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY || "",
  authDomain: process.env.FIREBASE_AUTH_DOMAIN || "",
  projectId: process.env.FIREBASE_PROJECT_ID || "",
  storageBucket: process.env.FIREBASE_STORAGE_BUCKET || "",
  messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID || "",
  appId: process.env.FIREBASE_APP_ID || "",
  measurementId: process.env.FIREBASE_MEASUREMENT_ID || ""
};

/**
 * Validates if Firebase credentials are fully populated.
 * @returns {boolean}
 */
function isFirebaseConfigured() {
  return Boolean(
    firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId
  );
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { firebaseConfig, isFirebaseConfigured };
}
