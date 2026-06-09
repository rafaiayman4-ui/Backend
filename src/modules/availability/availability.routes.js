import { Router } from 'express';
import * as availabilityController from './availability.controller.js';
import { verifyToken, requireRole } from '../../middleware/auth.js';
import { ROLES } from '../../config/constants.js';

const router = Router();

// Only CLIENT fetches availability right now, but maybe BARBER does too if booking manually
router.use(verifyToken);
router.get('/:shopId', requireRole(ROLES.CLIENT), availabilityController.getAvailability);

export default router;
