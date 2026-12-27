import { Router } from 'express';
import {
  exportCategories,
  exportIngredients,
} from '../controllers/export.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';

const router = Router();

router.get('/ingredients/export', authenticate, exportIngredients);
router.get('/categories/export', authenticate, exportCategories);

export default router;
