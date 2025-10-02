// Import the functions you need from the SDKs you need
// FIX: Use Firebase v8 'compat' imports to match the older API structure.
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import firebase from 'firebase/compat/app';
import { getFirestore } from 'firebase/firestore';

// IMPORTANT: Replace this with your actual Firebase project configuration
// Go to your Firebase project settings, find "Your apps", and copy the config object.
const firebaseConfig = {
  apiKey: "AIzaSyAF39oGgsS3TXvkNdIGqI6N0Z4LnG6W0iI",
  authDomain: "messmate-c475c.firebaseapp.com",
  projectId: "messmate-c475c",
  storageBucket: "messmate-c475c.appspot.com",
  messagingSenderId: "245415548919",
  appId: "1:245415548919:web:981b4e9d90ae16060400f2"
};


// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Get Firebase services
const db = getFirestore(app);
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

// Export services for use in other parts of the app
// FIX: Export the entire firebase object for access to v8 utilities like FieldValue.
// Export services for use in other parts of the app
// FIX: Export the entire firebase object for access to v8 utilities like FieldValue.
export { db, auth, googleProvider, firebase, app };
// Export services for use in other parts of the app
// export { db, auth, googleProvider };
