import { Router } from 'express';
import * as analyticsController from './analytics.controller.js';
import { verifyToken, requireRole } from '../../middleware/auth.js';
import { ROLES } from '../../config/constants.js';

const router = Router();

router.use(verifyToken);
router.use(requireRole(ROLES.ADMIN)); // Only SaaS owner can see global analytics

router.get('/shops/growth', analyticsController.getShopGrowth);
router.get('/revenue', analyticsController.getRevenueAnalytics);

export default router;
