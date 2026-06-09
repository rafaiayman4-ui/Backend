import { Router } from 'express';
import * as reviewsController from './reviews.controller.js';
import { verifyToken, requireRole } from '../../middleware/auth.js';
import { ROLES } from '../../config/constants.js';

const router = Router();

// Publicly viewable
router.get('/shop/:shopId', reviewsController.listShopReviews);

// Client posts review
router.post('/', verifyToken, requireRole(ROLES.CLIENT), reviewsController.createReview);

export default router;
