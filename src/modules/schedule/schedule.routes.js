import { Router } from 'express';
import * as scheduleController from './schedule.controller.js';
import { verifyToken, requireRole } from '../../middleware/auth.js';
import { ROLES } from '../../config/constants.js';

const router = Router();

router.use(verifyToken);
router.use(requireRole(ROLES.BARBER));

router.get('/', scheduleController.getMyOperatingHours);
router.put('/', scheduleController.updateMyOperatingHours);
router.get('/calendar', scheduleController.getCalendar);

export default router;
