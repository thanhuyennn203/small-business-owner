import { Router } from "express";
import {
  getIngredients,
  getIngredientById,
  getIngredientWithTransactions,
  createIngredient,
  createIngredientsBulk,
} from "../controllers/ingredient.controller.js";

const router = Router();

router.get("/", getIngredients);
router.get("/:id/transactions", getIngredientWithTransactions);
router.get("/:id", getIngredientById);

router.post("/", createIngredient);
router.post("/bulk", createIngredientsBulk);

export default router;
