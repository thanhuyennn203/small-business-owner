import { Router } from 'express';
import {
  getIngredients,
  getIngredientById,
  getIngredientWithTransactions,
  getIngredientImportTemplate,
  importIngredients,
  createIngredient,
  createIngredientsBulk,
  updateIngredient,
  deleteIngredient,
  restoreIngredient,
} from '../controllers/ingredient.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { uploadIngredientImport } from '../middlewares/ingredient-import.middleware.js';

const router = Router();

// Require authentication for all ingredient endpoints
router.use(authenticate);

// View ingredients
router.get('/', getIngredients);
router.get('/import/template', getIngredientImportTemplate);
router.get('/:id/transactions', getIngredientWithTransactions);
router.get('/:id', getIngredientById);

// Create ingredients
router.post('/import', uploadIngredientImport, importIngredients);
router.post('/', createIngredient);
router.post('/bulk', createIngredientsBulk);

// Update ingredient
router.put('/:id', updateIngredient);

// Soft delete ingredient
router.delete('/:id', deleteIngredient);

// Restore ingredient
router.patch('/:id/restore', restoreIngredient);

export default router;
