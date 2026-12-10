// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyCnXtrMcae6Z_RTsCb-gOH0ukwuN4jyzcI",
  authDomain: "site-de-l-onu.firebaseapp.com",
  projectId: "site-de-l-onu",
  storageBucket: "site-de-l-onu.firebasestorage.app",
  messagingSenderId: "134214459474",
  appId: "1:134214459474:web:e39f056e23c862e96e3f8b",
  measurementId: "G-RM4BM7MTE2"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);