import { randomBytes } from "node:crypto";

// Generate a temporary code before inserting an ingredient
export const generateTemporaryIngredientCode = () => {
  return `TMP-${randomBytes(8).toString("hex")}`;
};

// Generate the final ingredient code
export const generateIngredientCode = (categoryCode, ingredientId) => {
  return `${categoryCode}-${String(ingredientId).padStart(6, "0")}`;
};
