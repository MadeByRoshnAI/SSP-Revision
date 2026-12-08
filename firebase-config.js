/*
  Firebase settings. Paste the values from:
    Firebase console > Project settings > General > Your apps > Web app > SDK setup and configuration
  and the Web Push key from:
    Firebase console > Project settings > Cloud Messaging > Web Push certificates

  This config is not secret: it ships in every Firebase web app. Data is protected
  by Firebase Authentication and the Firestore security rules (firestore.rules).
  measurementId was left out on purpose: Google Analytics is not used.
*/
self.SSP_FIREBASE_CONFIG = {
  apiKey: "AIzaSyCrPq8NAL3W2k-rMfuLJD1D9HS0JjToyAo",
  authDomain: "ssp-revision.firebaseapp.com",
  projectId: "ssp-revision",
  storageBucket: "ssp-revision.firebasestorage.app",
  messagingSenderId: "1076583720864",
  appId: "1:1076583720864:web:ed50a645b22758a2c626c5"
};
self.SSP_VAPID_KEY = "PASTE_WEB_PUSH_KEY";
self.SSP_FIREBASE_VERSION = "13.4.0";
