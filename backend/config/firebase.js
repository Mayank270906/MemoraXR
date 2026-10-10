/**
 * Firebase Admin SDK Configuration (Optional Server-side)
 * Initializes Firebase Admin if service account credentials or environment variables are provided.
 */

let firebaseAdmin = null;
let firestore = null;
let auth = null;

try {
  if (process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_PRIVATE_KEY) {
    const admin = require("firebase-admin");
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n")
      })
    });
    firebaseAdmin = admin;
    firestore = admin.firestore();
    auth = admin.auth();
    console.log("[Firebase] Initialized Firebase Admin SDK successfully.");
  } else {
    console.log("[Firebase] No Firebase Admin credentials found in environment. Operating in Local-First Mock mode.");
  }
} catch (error) {
  console.warn("[Firebase] Warning: Could not initialize Firebase Admin SDK. Falling back to local mock store.", error.message);
}

module.exports = {
  firebaseAdmin,
  firestore,
  auth,
  isFirebaseActive: () => !!firestore
};
