import admin from 'firebase-admin';
import pool from '../config/db.js';

// Initialize Firebase Admin (requires GOOGLE_APPLICATION_CREDENTIALS or similar)
// For now, we'll check if initialized and skip if not to avoid crashes in dev without keys
let isFirebaseInitialized = false;

export const initFirebase = () => {
  if (process.env.FIREBASE_SERVICE_ACCOUNT) {
    try {
      const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
      });
      isFirebaseInitialized = true;
      console.log('Firebase Admin initialized');
    } catch (e) {
      console.error('Failed to initialize Firebase Admin:', e.message);
    }
  }
};

/**
 * Sends a push notification to all devices of a user.
 * @param {string} userId 
 * @param {object} payload - { title: string, body: string, data?: object }
 */
export const sendNotification = async (userId, payload) => {
  if (!isFirebaseInitialized) {
    console.log(`[Notification Mock] To User ${userId}: ${payload.title} - ${payload.body}`);
    return;
  }

  try {
    const [rows] = await pool.execute('SELECT fcm_token FROM user_devices WHERE user_id = ?', [userId]);
    const tokens = rows.map(r => r.fcm_token);

    if (tokens.length === 0) return;

    const message = {
      notification: {
        title: payload.title,
        body: payload.body,
      },
      data: payload.data || {},
      tokens: tokens,
    };

    const response = await admin.messaging().sendMulticast(message);
    console.log(`Sent ${response.successCount} notifications to user ${userId}`);
  } catch (error) {
    console.error('Error sending notification:', error);
  }
};
