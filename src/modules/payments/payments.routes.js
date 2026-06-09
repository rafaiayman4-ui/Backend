import { Router } from 'express';
import * as paymentsController from './payments.controller.js';
import { verifyToken } from '../../middleware/auth.js';

const router = Router();

router.use(verifyToken);
router.post('/intent', paymentsController.createPaymentIntent);

export default router;
