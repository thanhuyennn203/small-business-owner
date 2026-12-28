import { Router } from 'express';
import categoryRoutes from './category.routes.js';
import ingredientRoutes from './ingredient.routes.js';
import authRoutes from './auth.routes.js';
import stockTransactionRoutes from './stock-transaction.routes.js';
import stockCountRoutes from './stock-count.routes.js';
import dashboardRoutes from './dashboard.routes.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import stockAlertRoutes from './stock-alert.routes.js';
import exportRoutes from './export.routes.js';
import uploadRoutes from './upload.routes.js';

const router = Router();

router.use(exportRoutes);
router.use('/categories', categoryRoutes);
router.use('/ingredients', ingredientRoutes);
router.use('/stock-transactions', stockTransactionRoutes);
router.use('/stock-counts', stockCountRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/stock-alerts', stockAlertRoutes);
router.use('/auth', authRoutes);
router.use('/uploads', uploadRoutes);

export default router;
