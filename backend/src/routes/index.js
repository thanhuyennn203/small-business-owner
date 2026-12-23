import { Router } from 'express';
import categoryRoutes from './category.routes.js';
import ingredientRoutes from './ingredient.routes.js';
import authRoutes from './auth.routes.js';
import stockTransactionRoutes from './stock-transaction.routes.js';
import stockCountRoutes from './stock-count.routes.js';
import { authenticate } from '../middlewares/auth.middleware.js';

const router = Router();

router.use('/categories', authenticate, categoryRoutes);
router.use('/ingredients', ingredientRoutes);
router.use('/stock-transactions', stockTransactionRoutes);
router.use('/stock-counts', stockCountRoutes);
router.use('/auth', authRoutes);

export default router;
