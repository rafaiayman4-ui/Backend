import jwt from 'jsonwebtoken';
import User from '../../models/User.model.js';
import Shop from '../../models/Shop.model.js';

// Single long-lived MVP strategy: 30 days for all tokens.
const generateToken = (user, expiresIn = '30d') => {
  return jwt.sign(
    { sub: user._id.toString(), shopId: user.shopId?.toString() ?? null, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn }
  );
};

// ── Login ─────────────────────────────────────────────────────────────────
export const loginUser = async ({ email, password }) => {
  const user = await User.findOne({ email, isActive: true }).select('+passwordHash');
  if (!user) throw new Error('Invalid credentials');

  const isMatch = await user.comparePassword(password);
  if (!isMatch) throw new Error('Invalid credentials');

  const token = generateToken(user, '30d');

  return {
    token,
    user: {
      id:    user._id,
      name:  user.name,
      email: user.email,
      role:  user.role,
      shopId: user.shopId
    },
  };
};

// ── Register Client (self-signup from mobile app) ─────────────────────────
export const registerClient = async ({ name, email, password, phone }) => {
  const exists = await User.findOne({ email });
  if (exists) throw new Error('Email already in use');

  const user = await User.create({
    name,
    email,
    passwordHash: password, // pre-save hook hashes it
    role:  'CLIENT',
    phone: phone ?? null,
    shopId: null,
  });

  const token = generateToken(user, '30d');
  return { 
    token, 
    user: { 
        id: user._id, 
        name: user.name, 
        email: user.email, 
        role: user.role,
        shopId: null 
    } 
  };
};
