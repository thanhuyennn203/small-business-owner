import { Router } from "express";
import { createStockCounts } from "../controllers/stock-transaction.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";

const router = Router();
router.use(authenticate);
router.post("/", createStockCounts);

export default router;
