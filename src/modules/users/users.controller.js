import bcrypt from 'bcryptjs';
import pool from '../../config/db.js';
import { success, error } from '../../utils/response.js';
import * as queries from './users.queries.js';

export const getMe = async (req, res) => {
  try {
    const [rows] = await pool.execute(queries.getUserById, [req.userId]);
    if (rows.length === 0) return error(res, 'User not found', 404);

    return success(res, rows[0]);
  } catch (err) {
    console.error(err);
    return error(res, 'Error fetching profile', 500);
  }
};

export const updateMe = async (req, res) => {
  const { fullName, phoneNumber, avatarUrl } = req.body;
  if (!fullName) return error(res, 'Full name is required');

  try {
    await pool.execute(queries.updateProfile, [
      fullName,
      phoneNumber || null,
      avatarUrl || null,
      req.userId
    ]);

    return success(res, null, 200, 'Profile updated successfully');
  } catch (err) {
    console.error(err);
    return error(res, 'Error updating profile', 500);
  }
};

export const changePassword = async (req, res) => {
  const { oldPassword, newPassword } = req.body;
  if (!oldPassword || !newPassword) {
    return error(res, 'Old and new passwords are required');
  }

  try {
    const [rows] = await pool.execute(queries.getPasswordHash, [req.userId]);
    if (rows.length === 0) return error(res, 'User not found', 404);

    const match = await bcrypt.compare(oldPassword, rows[0].password_hash);
    if (!match) return error(res, 'Incorrect old password', 400);

    const hash = await bcrypt.hash(newPassword, 10);
    await pool.execute(queries.updatePassword, [hash, req.userId]);

    return success(res, null, 200, 'Password changed successfully');
  } catch (err) {
    console.error(err);
    return error(res, 'Error changing password', 500);
  }
};

export const updateSettings = async (req, res) => {
  const settings = req.body; // Expecting JSON object

  try {
    await pool.execute(queries.updateSettings, [
      JSON.stringify(settings),
      req.userId
    ]);

    return success(res, null, 200, 'Settings updated successfully');
  } catch (err) {
    console.error(err);
    return error(res, 'Error updating settings', 500);
  }
};
