/**
 * Firebase Admin SDK initialization.
 * Uses the same Firebase project as Oracle API (questly-oracle-dev / questly-oracle-prod).
 */

import { initializeApp, cert, type App } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';

let app: App | undefined;

interface FirebaseAdmin {
  auth(): Auth;
}

export function getFirebaseAdmin(): FirebaseAdmin {
  if (!app) {
    const projectId = process.env.FIREBASE_PROJECT_ID ?? 'questly-oracle-dev';

    // In Cloud Run: uses ADC (Application Default Credentials)
    // Locally: uses GOOGLE_APPLICATION_CREDENTIALS or gcloud ADC
    if (process.env.FIREBASE_SERVICE_ACCOUNT_KEY) {
      const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY);
      app = initializeApp({ credential: cert(serviceAccount), projectId });
    } else {
      app = initializeApp({ projectId });
    }
  }

  return { auth: () => getAuth(app) };
}
