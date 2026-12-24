import { Router } from 'express';
import {
  createStockTransactions,
  getStockTransactions,
} from '../controllers/stock-transaction.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';

const router = Router();
router.use(authenticate);
router.get('/', getStockTransactions);
router.post('/', createStockTransactions);

export default router;
