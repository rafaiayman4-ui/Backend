import { Router } from 'express';
import * as servicesController from './services.controller.js';
import { verifyToken, requireRole } from '../../middleware/auth.js';
import { ROLES } from '../../config/constants.js';

const router = Router();

router.use(verifyToken);
router.use(requireRole(ROLES.BARBER));

router.get('/my-shop', servicesController.listMyServices);
router.post('/', servicesController.createService);
router.put('/:id', servicesController.editService);
router.delete('/:id', servicesController.deleteService);

export default router;
