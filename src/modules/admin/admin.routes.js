import { Router } from 'express';
import * as adminController from './admin.controller.js';
import { verifyToken, requireRole } from '../../middleware/auth.js';
import { ROLES } from '../../config/constants.js';

const router = Router();

router.use(verifyToken);
router.use(requireRole(ROLES.ADMIN));

router.get('/shops/pending', adminController.listPendingShops);
router.put('/shops/:id/approve', adminController.approveShop);
router.put('/shops/:id/reject', adminController.rejectShop);
router.delete('/shops/:id', adminController.deleteShop);
router.get('/shops', adminController.listAllShops);
router.put('/shops/:id/plan', adminController.updateShopPlan);

router.get('/users', adminController.listUsers);
router.delete('/users/:id', adminController.deactivateUser);

export default router;
