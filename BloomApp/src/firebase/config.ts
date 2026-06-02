// BloomApp/src/firebase/config.ts
// Firebase initialization — replace with your actual config values

import { initializeApp, getApps } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { initializeAuth, getReactNativePersistence } from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Replace with your actual Firebase project config
const firebaseConfig = {
  apiKey: "AIzaSyDKAizy3PsmTsqzDzvs9vpobTAbwhxV0qM",
  authDomain: "bloom-c0874.firebaseapp.com",
  projectId: "bloom-c0874",
  storageBucket: "bloom-c0874.firebasestorage.app",
  messagingSenderId: "632937179339",
  appId: "1:632937179339:web:46ed2573ddf56be2d6534e",
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

export const db = getFirestore(app);

export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});
