import { Router } from 'express';
import * as usersController from './users.controller.js';
import { verifyToken, requireRole } from '../../middleware/auth.js';
import { ROLES } from '../../config/constants.js';

const router = Router();

router.use(verifyToken);
router.use(requireRole(ROLES.CLIENT, ROLES.BARBER, ROLES.ADMIN));

router.get('/me', usersController.getMe);
router.put('/me', usersController.updateMe);
router.put('/me/password', usersController.changePassword);
router.patch('/settings', usersController.updateSettings);

export default router;
