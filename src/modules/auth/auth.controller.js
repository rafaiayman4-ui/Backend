import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../../config/db.js';
import { generateOtp } from '../../utils/generateOtp.js';
import { success, error } from '../../utils/response.js';
import { ROLES, SHOP_STATUS } from '../../config/constants.js';
import * as queries from './auth.queries.js';

export const sendOtp = async (req, res) => {
  const { phoneNumber } = req.body;
  if (!phoneNumber) return error(res, 'Phone number is required');

  const { code, expiresAt } = generateOtp();
  const id = crypto.randomUUID();

  try {
    await pool.execute(queries.insertOtp, [id, phoneNumber, code, expiresAt]);

    // TODO: send SMS via Twilio here
    const payload = process.env.NODE_ENV === 'development' ? { code, expiresAt } : {};
    return success(res, payload, 200, 'OTP sent');
  } catch (err) {
    console.error(err);
    return error(res, 'Error generating OTP', 500);
  }
};

export const verifyOtp = async (req, res) => {
  const { phoneNumber, code } = req.body;
  if (!phoneNumber || !code) return error(res, 'Phone number and code required');

  try {
    const [rows] = await pool.execute(queries.getValidOtp, [phoneNumber, code]);
    
    if (rows.length === 0) {
      return error(res, 'Invalid or expired OTP', 400);
    }

    const otpRecord = rows[0];
    await pool.execute(queries.markOtpUsed, [otpRecord.id]);

    return success(res, null, 200, 'OTP verified successfully');
  } catch (err) {
    console.error(err);
    return error(res, 'Error verifying OTP', 500);
  }
};

export const registerClient = async (req, res) => {
  const { email, password, fullName, phoneNumber } = req.body;
  if (!email || !password || !fullName || !phoneNumber) {
    return error(res, 'Missing required fields');
  }

  try {
    // We assume the client passed the OTP check step right before calling this.
    // In a stricter system, you might pass an `otpToken` to really enforce it here.
    const [existing] = await pool.execute(queries.getUserByEmail, [email]);
    if (existing.length > 0) return error(res, 'Email already in use', 400);

    const userId = crypto.randomUUID();
    const hash = await bcrypt.hash(password, 10);

    await pool.execute(queries.insertUser, [
      userId, email, hash, fullName, phoneNumber, ROLES.CLIENT, true
    ]);

    return success(res, { userId }, 201, 'Client registered successfully');
  } catch (err) {
    console.error(err);
    return error(res, 'Error registering client', 500);
  }
};

export const registerBarber = async (req, res) => {
  const { email, password, fullName, phoneNumber, shopName, city, district } = req.body;
  if (!email || !password || !fullName || !phoneNumber || !shopName) {
    return error(res, 'Missing required fields');
  }

  const connection = await pool.getConnection();

  try {
    const [existing] = await connection.execute(queries.getUserByEmail, [email]);
    if (existing.length > 0) {
      connection.release();
      return error(res, 'Email already in use', 400);
    }

    const { bio, chairs, specialties } = req.body;

    const userId = crypto.randomUUID();
    const hash = await bcrypt.hash(password, 10);

    await connection.beginTransaction();

    await connection.execute(queries.insertUser, [
      userId, email, hash, fullName, phoneNumber, ROLES.BARBER, true
    ]);

    const shopId = crypto.randomUUID();
    await connection.execute(queries.insertShop, [
      shopId, 
      userId, 
      shopName, 
      bio || null, 
      city || null, 
      district || null, 
      chairs || 1, 
      JSON.stringify(specialties || []), 
      SHOP_STATUS.PENDING
    ]);

    await connection.commit();
    return success(res, { userId, shopId }, 201, 'Barber and Shop registered successfully (Pending Approval)');
  } catch (err) {
    await connection.rollback();
    console.error(err);
    return error(res, 'Error registering barber', 500);
  } finally {
    connection.release();
  }
};

export const login = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return error(res, 'Email and password required');

  try {
    const [rows] = await pool.execute(queries.getUserByEmail, [email]);
    if (rows.length === 0) return error(res, 'Invalid credentials', 401);

    const user = rows[0];
    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) return error(res, 'Invalid credentials', 401);

    // Fetch shop ID if Barber
    let shopId = null;
    let shopStatus = null;
    if (user.role === ROLES.BARBER) {
      const [shopRows] = await pool.execute(`SELECT id, status FROM shops WHERE owner_id = ? LIMIT 1`, [user.id]);
      if (shopRows.length > 0) {
        shopId = shopRows[0].id;
        shopStatus = shopRows[0].status;
      }
    }

    const payload = {
      userId: user.id,
      role: user.role,
      ...(shopId && { shopId }),
      ...(shopStatus && { shopStatus }),
    };

    const token = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || '24h',
    });

    return success(res, {
      token,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        role: user.role,
        shopId,
        shopStatus
      }
    }, 200, 'Login successful');
  } catch (err) {
    console.error(err);
    return error(res, 'Error during login', 500);
  }
};
