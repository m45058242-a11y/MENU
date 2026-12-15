
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyC8o25nYJ3v2SnfpaOHrr3MC8Serp5i90w",
  authDomain: "masko-restaurant.firebaseapp.com",
  projectId: "masko-restaurant",
  storageBucket: "masko-restaurant.firebasestorage.app",
  messagingSenderId: "867479893106",
  appId: "1:867479893106:web:ae7036bfd99c1cd340beeb",
  measurementId: "G-720KMGBP6B"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
