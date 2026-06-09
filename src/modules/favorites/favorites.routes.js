import { Router } from 'express';
import * as favoritesController from './favorites.controller.js';
import { verifyToken, requireRole } from '../../middleware/auth.js';
import { ROLES } from '../../config/constants.js';

const router = Router();

router.use(verifyToken);
router.use(requireRole(ROLES.CLIENT));

router.get('/', favoritesController.listFavorites);
router.get('/:shopId/check', favoritesController.checkFavorite);
router.post('/:shopId', favoritesController.addFavorite);
router.delete('/:shopId', favoritesController.removeFavorite);

export default router;
