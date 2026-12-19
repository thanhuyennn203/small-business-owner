import { Router } from "express";
import {
  getIngredients,
  getIngredientById,
  getIngredientWithTransactions,
  createIngredient,
  createIngredientsBulk,
} from "../controllers/ingredient.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";

const router = Router();

router.get("/", getIngredients);
router.get("/:id/transactions", getIngredientWithTransactions);
router.get("/:id", getIngredientById);

router.post("/", authenticate, createIngredient);
router.post("/bulk", authenticate, createIngredientsBulk);

export default router;
