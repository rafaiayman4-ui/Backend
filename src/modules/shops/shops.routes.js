import { Router } from 'express';
import * as shopsController from './shops.controller.js';
import { verifyToken, requireRole } from '../../middleware/auth.js';
import { ROLES } from '../../config/constants.js';
import { shopImageUpload, handleUploadErrors } from '../../middleware/upload.js';

const router = Router();

router.use(verifyToken);

// Barber access
router.get('/my-shop', requireRole(ROLES.BARBER), shopsController.getMyShop);
router.put('/my-shop', requireRole(ROLES.BARBER), shopsController.updateMyShop);
router.post('/my-shop/toggle-status', requireRole(ROLES.BARBER), shopsController.toggleShopStatus);

// Shop images (Barber)
router.get('/my-shop/images', requireRole(ROLES.BARBER), shopsController.listMyShopImages);
router.post(
  '/my-shop/images',
  requireRole(ROLES.BARBER),
  (req, res, next) => shopImageUpload.array('images', 8)(req, res, (err) => handleUploadErrors(err, req, res, next)),
  shopsController.uploadShopImages
);
router.delete('/my-shop/images/:imageId', requireRole(ROLES.BARBER), shopsController.deleteShopImage);

// Public shop images
router.get('/:id/images', requireRole(ROLES.CLIENT, ROLES.BARBER), shopsController.listPublicShopImages);

// Client access (moved below specific routes)
router.get('/', requireRole(ROLES.CLIENT), shopsController.listShops);
router.get('/:id', requireRole(ROLES.CLIENT), shopsController.getShopDetail);

export default router;
