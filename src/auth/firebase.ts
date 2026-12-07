/**
 * Firebase Admin SDK initialization.
 *
 * In Cloud Run: the default SA (maximal-muse project) impersonates
 * sa-oracle-mcp@questly-oracle-prod to create custom tokens in the
 * Firebase prod project. This requires serviceAccountTokenCreator on
 * the target SA.
 */

import { initializeApp, cert, type App } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';
import { GoogleAuth } from 'google-auth-library';

let app: App | undefined;

interface FirebaseAdmin {
  auth(): Auth;
}

export function getFirebaseAdmin(): FirebaseAdmin {
  if (!app) {
    const projectId = process.env.FIREBASE_PROJECT_ID ?? 'questly-oracle-dev';

    if (process.env.FIREBASE_SERVICE_ACCOUNT_KEY) {
      // Explicit SA key (dev or CI)
      const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY);
      app = initializeApp({ credential: cert(serviceAccount), projectId });
    } else if (process.env.FIREBASE_SA_EMAIL) {
      // Impersonation mode (Cloud Run): use the target SA email
      // Firebase Admin will use ADC + impersonation automatically
      // when serviceAccountId is set
      app = initializeApp({
        projectId,
        serviceAccountId: process.env.FIREBASE_SA_EMAIL,
      });
    } else {
      // Default ADC (works when SA belongs to the same Firebase project)
      app = initializeApp({ projectId });
    }
  }

  return { auth: () => getAuth(app) };
}
