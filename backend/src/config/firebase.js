const admin = require('firebase-admin');
const path = require('path');

if (!admin.apps.length) {
  // Production (Render): set FIREBASE_SERVICE_ACCOUNT_JSON as the full JSON string
  // Local dev: set FIREBASE_SERVICE_ACCOUNT_PATH as a path to the JSON file
  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;

  const projectId = process.env.FIREBASE_PROJECT_ID || 'learwithflow';

  if (serviceAccountJson) {
    // Parse directly from environment variable (production)
    const serviceAccount = JSON.parse(serviceAccountJson);
    admin.initializeApp({ credential: admin.credential.cert(serviceAccount), projectId });
  } else if (serviceAccountPath) {
    const serviceAccount = require(path.resolve(serviceAccountPath));
    admin.initializeApp({ credential: admin.credential.cert(serviceAccount), projectId });
  } else {
    // GCP: use Application Default Credentials
    admin.initializeApp({ credential: admin.credential.applicationDefault(), projectId });
  }
}

module.exports = admin;
