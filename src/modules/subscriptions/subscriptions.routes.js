import { Router } from 'express';
import * as subController from './subscriptions.controller.js';
import { verifyToken, requireRole } from '../../middleware/auth.js';
import { ROLES } from '../../config/constants.js';

const router = Router();

// Webhook must be BEFORE auth middleware and use raw body
router.post('/webhook', subController.handleWebhook);

router.use(verifyToken);
router.use(requireRole(ROLES.BARBER)); // Only barbers can manage their subscriptions

router.post('/checkout', subController.createCheckoutSession);

export default router;
