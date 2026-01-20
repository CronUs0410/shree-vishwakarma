import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getFunctions } from "firebase/functions";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY ?? "AIzaSyC25VAhUXIOWCjTcpXkcoFzUf7thN921_8",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ?? "shri-vishwakarma-radiator.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID ?? "shri-vishwakarma-radiator",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ?? "shri-vishwakarma-radiator.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? "122929497828",
  appId: import.meta.env.VITE_FIREBASE_APP_ID ?? "1:122929497828:web:fb240284cc60c66c628ef1",
};

if (
  !firebaseConfig.apiKey ||
  !firebaseConfig.authDomain ||
  !firebaseConfig.projectId ||
  !firebaseConfig.storageBucket ||
  !firebaseConfig.messagingSenderId ||
  !firebaseConfig.appId
) {
  throw new Error("Missing Firebase config env vars. Please set VITE_FIREBASE_* in your environment.");
}

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const functions = getFunctions(app);