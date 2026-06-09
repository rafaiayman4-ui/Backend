import { Router } from 'express';
import * as teamController from './team.controller.js';
import { verifyToken, requireRole } from '../../middleware/auth.js';
import { ROLES } from '../../config/constants.js';

const router = Router();

router.use(verifyToken);
router.use(requireRole(ROLES.BARBER));

router.get('/', teamController.getTeam);
router.post('/', teamController.addStaff);
router.delete('/:staffId', teamController.removeStaff);

export default router;
