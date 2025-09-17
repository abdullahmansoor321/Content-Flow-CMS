import { initializeApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider, OAuthProvider } from 'firebase/auth'

const firebaseConfig = {
  apiKey: "AIzaSyBhojulFcZiSz4oLLZCA6dQJMwH3sBnvA0",
  authDomain: "dashboard-60081.firebaseapp.com",
  projectId: "dashboard-60081",
  storageBucket: "dashboard-60081.firebasestorage.app",
  messagingSenderId: "52961611018",
  appId: "1:52961611018:web:f07afdad4a33a616b43ef3",
  measurementId: "G-Q92KSHDSRG"
}

const app = initializeApp(firebaseConfig)
const auth = getAuth(app)
const googleProvider = new GoogleAuthProvider()
const appleProvider = new OAuthProvider('apple.com')

export { auth, googleProvider, appleProvider }
