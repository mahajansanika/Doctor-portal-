import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'
import { getFunctions } from 'firebase/functions'
import { getStorage } from 'firebase/storage'

// TODO: Replace with your Firebase project config

  const firebaseConfig = {
  apiKey: "AIzaSyAVCwWo7VZZon7Q3aIztnfCWoPXwikeoUc",
  authDomain: "healix-99974.firebaseapp.com",
  projectId: "healix-99974",
  storageBucket: "healix-99974.appspot.app",
  messagingSenderId: "382888000793",
  appId: "1:382888000793:web:8c98e1ef256f60ff5e1988",
  measurementId: "G-JD4RNRECXL"
};

const app = initializeApp(firebaseConfig)

export const auth = getAuth(app)
export const db = getFirestore(app)
export const functions = getFunctions(app)
export const storage = getStorage(app)

export default app
