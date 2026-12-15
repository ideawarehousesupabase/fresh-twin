import { initializeApp, getApps, getApp } from "firebase/app";
import { connectFirestoreEmulator, getFirestore, initializeFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

const firstInit = getApps().length === 0;
export const app = firstInit ? initializeApp(firebaseConfig) : getApp();
// ignoreUndefinedProperties: optional fields (e.g. notes) can be left undefined on writes.
export const db = firstInit
  ? initializeFirestore(app, { ignoreUndefinedProperties: true })
  : getFirestore(app);

// Local development against the Firestore emulator: set VITE_FIRESTORE_EMULATOR=localhost:8080
// in .env.local, then run `npx firebase-tools emulators:start --only firestore`.
const emulator = import.meta.env.VITE_FIRESTORE_EMULATOR as string | undefined;
if (firstInit && emulator) {
  const [host, port] = emulator.split(":");
  connectFirestoreEmulator(db, host, Number(port) || 8080);
}
