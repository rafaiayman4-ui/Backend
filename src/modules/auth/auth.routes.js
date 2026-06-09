import { Router } from 'express';
import * as authController from './auth.controller.js';

const router = Router();

router.post('/send-otp', authController.sendOtp);
router.post('/verify-otp', authController.verifyOtp);
router.post('/register/client', authController.registerClient);
router.post('/register/barber', authController.registerBarber);
router.post('/login', authController.login);

export default router;
