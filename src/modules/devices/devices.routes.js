import { Router } from 'express';
import * as devicesController from './devices.controller.js';
import { verifyToken } from '../../middleware/auth.js';

const router = Router();

router.use(verifyToken);
router.post('/token', devicesController.saveToken);

export default router;
