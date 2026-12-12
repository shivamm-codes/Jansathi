import { FirebaseApp, getApps, initializeApp } from 'firebase/app';
import { Analytics, getAnalytics, isSupported } from 'firebase/analytics';
import {
  Auth,
  createUserWithEmailAndPassword,
  getAuth,
  isSignInWithEmailLink,
  sendSignInLinkToEmail,
  signInWithEmailAndPassword,
  signInWithEmailLink,
} from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
  appId: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID as string | undefined,
};

export function isFirebaseConfigured(): boolean {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.authDomain &&
      firebaseConfig.projectId &&
      firebaseConfig.appId
  );
}

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;
let cachedAnalytics: Analytics | null = null;

function getFirebaseApp(): FirebaseApp {
  if (cachedApp) return cachedApp;
  cachedApp = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  if (typeof window !== 'undefined' && firebaseConfig.measurementId && !cachedAnalytics) {
    void isSupported().then((supported) => {
      if (supported && cachedApp) {
        cachedAnalytics = getAnalytics(cachedApp);
      }
    });
  }
  return cachedApp;
}

function getFirebaseAuth(): Auth {
  if (cachedAuth) return cachedAuth;
  cachedAuth = getAuth(getFirebaseApp());
  return cachedAuth;
}

export async function signInWithFirebaseEmailPassword(
  email: string,
  password: string,
  isSignUp: boolean
): Promise<{ uid: string; email: string | null }> {
  const auth = getFirebaseAuth();
  const cred = isSignUp
    ? await createUserWithEmailAndPassword(auth, email, password)
    : await signInWithEmailAndPassword(auth, email, password);
  return {
    uid: cred.user.uid,
    email: cred.user.email,
  };
}

const EMAIL_LINK_STORAGE_KEY = 'jansathi_email_for_signin';

export async function sendFirebasePasswordlessLink(email: string): Promise<void> {
  const auth = getFirebaseAuth();
  const actionCodeSettings = {
    url: window.location.origin,
    handleCodeInApp: true,
  };
  await sendSignInLinkToEmail(auth, email, actionCodeSettings);
  try {
    window.localStorage.setItem(EMAIL_LINK_STORAGE_KEY, email);
  } catch {
    // Ignore storage errors
  }
}

export function checkIsFirebaseEmailLink(): boolean {
  if (!isFirebaseConfigured() || typeof window === 'undefined') return false;
  const auth = getFirebaseAuth();
  return isSignInWithEmailLink(auth, window.location.href);
}

export function getSavedEmailForLink(): string {
  try {
    return window.localStorage.getItem(EMAIL_LINK_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export async function completeFirebaseEmailLinkSignIn(
  email: string
): Promise<{ uid: string; email: string | null }> {
  const auth = getFirebaseAuth();
  const cred = await signInWithEmailLink(auth, email, window.location.href);
  try {
    window.localStorage.removeItem(EMAIL_LINK_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  return {
    uid: cred.user.uid,
    email: cred.user.email,
  };
}
