import { Router } from 'express';
import {
  exportCategories,
  exportIngredients,
  exportRestock,
  exportStockTransactions,
} from '../controllers/export.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';

const router = Router();

router.get('/ingredients/export', authenticate, exportIngredients);
router.get('/categories/export', authenticate, exportCategories);
router.get('/stock-transactions/export', authenticate, exportStockTransactions);
router.get('/stock-alerts/export', authenticate, exportRestock);

export default router;
