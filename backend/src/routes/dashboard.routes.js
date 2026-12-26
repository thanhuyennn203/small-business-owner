import { Router } from 'express';
import {
  getStockMovement,
  getSummary,
} from '../controllers/dashboard.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(authenticate);
router.get('/summary', getSummary);
router.get('/stock-movement', getStockMovement);

export default router;
