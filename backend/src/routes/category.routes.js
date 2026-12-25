import { Router } from 'express';
import {
  getCategories,
  getCategory,
  createCategory,
  updateCategory,
  deleteCategory,
  restoreCategory,
} from '../controllers/category.controller.js';
import {
  validateId,
  validateCategoryBody,
  validateCategoryQuery,
} from '../middlewares/validate.middleware.js';
import { authenticate } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(authenticate);

router.get('/', validateCategoryQuery, getCategories);
router.post('/', validateCategoryBody, createCategory);
router.get('/:id', validateId, getCategory);
router.put('/:id', validateId, validateCategoryBody, updateCategory);
router.delete('/:id', validateId, deleteCategory);
router.patch('/:id/restore', validateId, restoreCategory);

export default router;
