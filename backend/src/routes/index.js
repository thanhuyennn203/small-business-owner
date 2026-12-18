import { Router } from "express";
import categoryRoutes from "./category.routes.js";
import ingredientRoutes from "./ingredient.routes.js";

const router = Router();

router.use("/categories", categoryRoutes);
router.use("/ingredients", ingredientRoutes);

export default router;
