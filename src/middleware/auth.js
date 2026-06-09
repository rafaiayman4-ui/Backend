import jwt from 'jsonwebtoken';
import { error } from '../utils/response.js';

export const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return error(res, 'Authentication token required', 401);
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.userId;
    req.userRole = decoded.role;
    req.shopId = decoded.shopId; // Only available for BARBER role usually
    next();
  } catch (err) {
    return error(res, 'Invalid or expired token', 401);
  }
};

export const requireRole = (...roles) => {
  return (req, res, next) => {
    if (!req.userRole || !roles.includes(req.userRole)) {
      return error(res, 'Forbidden: insufficient permissions', 403);
    }
    next();
  };
};
