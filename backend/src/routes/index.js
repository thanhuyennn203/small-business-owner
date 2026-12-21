import { Router } from "express";
import categoryRoutes from "./category.routes.js";
import ingredientRoutes from "./ingredient.routes.js";
import authRoutes from "./auth.routes.js";
import { authenticate } from '../middlewares/auth.middleware.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/categories', authenticate, categoryRoutes);  // requires token
router.use("/ingredients", ingredientRoutes);

export default router;
