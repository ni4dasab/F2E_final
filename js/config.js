import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";


const firebaseConfig = {
  apiKey: "AIzaSyBHwj4MybdoPv_Mo1P4LvUDAI_EyNxqxhM",
  authDomain: "pixel-museum-c4c6c.firebaseapp.com",
  projectId: "pixel-museum-c4c6c",
  storageBucket: "pixel-museum-c4c6c.firebasestorage.app",
  messagingSenderId: "521438056246",
  appId: "1:521438056246:web:2674bd90bd8981163aed97"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

// EmailJS 金鑰設定
export const EMAILJS_CONFIG = {
  SERVICE_ID: "service_2ozbcvq",
  TEMPLATE_ID: "template_r8g0uxd",
  PUBLIC_KEY: "-Xn4iAPYfXg26KDGm"
};