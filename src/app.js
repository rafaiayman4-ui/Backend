import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'path';

const app = express();

app.use(helmet());

const allowedOrigin = process.env.FRONTEND_URL;
if (!allowedOrigin) {
  console.warn('[WARN] FRONTEND_URL is not set — CORS will block all cross-origin requests');
}
app.use(cors({
  origin: allowedOrigin || false,
  credentials: true
}));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: 'Too many auth attempts from this IP, please try again after 15 minutes'
});

const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  message: 'Too many requests from this IP, please try again after 15 minutes'
});

// Raw body for Stripe Webhooks
app.use('/api/subscriptions/webhook', express.raw({ type: 'application/json' }));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request Logger Middleware
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl} ${res.statusCode} - ${duration}ms`);
  });
  next();
});

// Static files for uploads (shop images, avatars, etc.)
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads'), {
  maxAge: '7d',
  setHeaders: (res) => {
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  },
}));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date() });
});

// Route Imports
import authRoutes from './modules/auth/auth.routes.js';
import usersRoutes from './modules/users/users.routes.js';
import shopsRoutes from './modules/shops/shops.routes.js';
import servicesRoutes from './modules/services/services.routes.js';
import scheduleRoutes from './modules/schedule/schedule.routes.js';
import availabilityRoutes from './modules/availability/availability.routes.js';
import appointmentsRoutes from './modules/appointments/appointments.routes.js';
import favoritesRoutes from './modules/favorites/favorites.routes.js';
import reviewsRoutes from './modules/reviews/reviews.routes.js';
import dashboardRoutes from './modules/dashboard/dashboard.routes.js';
import adminRoutes from './modules/admin/admin.routes.js';
import paymentsRoutes from './modules/payments/payments.routes.js';
import devicesRoutes from './modules/devices/devices.routes.js';
import analyticsRoutes from './modules/analytics/analytics.routes.js';
import subscriptionRoutes from './modules/subscriptions/subscriptions.routes.js';
import teamRoutes from './modules/team/team.routes.js';

// Mount Routes
app.use('/api', globalLimiter);
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/shops', shopsRoutes);
app.use('/api/services', servicesRoutes);
app.use('/api/schedule', scheduleRoutes);
app.use('/api/availability', availabilityRoutes);
app.use('/api/appointments', appointmentsRoutes);
app.use('/api/favorites', favoritesRoutes);
app.use('/api/reviews', reviewsRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/payments', paymentsRoutes);
app.use('/api/devices', devicesRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/subscriptions', subscriptionRoutes);
app.use('/api/team', teamRoutes);

// Fallback error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    message: 'Internal Server Error'
  });
});

export default app;
