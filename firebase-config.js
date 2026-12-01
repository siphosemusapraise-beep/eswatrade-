// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyAbC3kaPnMISyqW7lEFOTIgaUDXErqsypI",
  authDomain: "eswatrade.firebaseapp.com",
  projectId: "eswatrade",
  storageBucket: "eswatrade.firebasestorage.app",
  messagingSenderId: "386711843529",
  appId: "1:386711843529:web:38ca10b32060e8b5729318",
  measurementId: "G-YFJFR3G4L0"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
