import { Router } from 'express';
import { getStockAlerts } from '../controllers/stock-alert.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(authenticate);

router.get('/', getStockAlerts);

export default router;
