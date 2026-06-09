import { Router } from 'express';
import * as dashboardController from './dashboard.controller.js';
import { verifyToken, requireRole } from '../../middleware/auth.js';
import { requirePlan } from '../../middleware/plans.js';
import { ROLES } from '../../config/constants.js';

const router = Router();

router.use(verifyToken);
router.use(requireRole(ROLES.BARBER));

router.get('/', requirePlan(['PRO', 'ENTERPRISE']), dashboardController.getDashboardAnalytics);

export default router;
