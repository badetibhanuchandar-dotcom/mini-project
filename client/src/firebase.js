import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyBF6h3iWGfBQq5Lkit1u-h_hhS6IxpCfE0",
  authDomain: "group-analyzer.firebaseapp.com",
  projectId: "group-analyzer",
  storageBucket: "group-analyzer.firebasestorage.app",
  messagingSenderId: "937804192758",
  appId: "1:937804192758:web:562023823aff79dd2685d7",
  measurementId: "G-1J220KPCE4"
};

export const app = initializeApp(firebaseConfig);
export const analytics = typeof window !== "undefined" ? getAnalytics(app) : null;
export const db = getFirestore(app);
export const auth = getAuth(app);
export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && !firebaseConfig.apiKey.includes("PASTE_YOUR_")
);

