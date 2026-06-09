import pool from '../../config/db.js';
import { success, error } from '../../utils/response.js';

export const saveToken = async (req, res) => {
  const { fcmToken, deviceType } = req.body;
  
  if (!fcmToken) {
    return error(res, 'fcmToken is required', 400);
  }

  try {
    // Upsert logic: update token if device_id or similar exists, but here we'll just link token to user
    // In a real app, you might want to track deviceId to avoid multiple entries per device
    const sql = `
      INSERT INTO user_devices (user_id, fcm_token, device_type)
      VALUES (?, ?, ?)
      ON DUPLICATE KEY UPDATE fcm_token = ?, device_type = ?, updated_at = CURRENT_TIMESTAMP
    `;
    
    await pool.execute(sql, [
      req.userId,
      fcmToken,
      deviceType || 'UNKNOWN',
      fcmToken,
      deviceType || 'UNKNOWN'
    ]);

    return success(res, null, 201, 'Device token saved');
  } catch (err) {
    console.error('Error saving device token:', err);
    return error(res, 'Error saving device token', 500);
  }
};
