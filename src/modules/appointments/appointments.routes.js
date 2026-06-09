import { Router } from 'express';
import * as appointmentsController from './appointments.controller.js';
import { verifyToken, requireRole } from '../../middleware/auth.js';
import { ROLES } from '../../config/constants.js';

const router = Router();

router.use(verifyToken);

// Client
router.post('/reserve', requireRole(ROLES.CLIENT), appointmentsController.reserveSlot);
router.post('/', requireRole(ROLES.CLIENT), appointmentsController.createAppointment);
router.get('/my', requireRole(ROLES.CLIENT), appointmentsController.listMyAppointments);

// Barber
router.get('/shop', requireRole(ROLES.BARBER), appointmentsController.listShopAppointments);
router.put('/:id/complete', requireRole(ROLES.BARBER), appointmentsController.completeAppointment);

// Shared
router.put('/:id/cancel', requireRole(ROLES.CLIENT, ROLES.BARBER), appointmentsController.cancelAppointment);
router.get('/:id', requireRole(ROLES.CLIENT, ROLES.BARBER), appointmentsController.getSingleAppointment);

export default router;
