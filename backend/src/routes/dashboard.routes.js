import { Router } from 'express';
import { getStockMovement } from '../controllers/dashboard.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(authenticate);
router.get('/stock-movement', getStockMovement);

export default router;
