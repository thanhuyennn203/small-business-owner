import * as ingredientService from "../services/ingredient.service.js";
import { success } from "../utils/response.js";

export const getIngredients = async (req, res, next) => {
  try {
    const result = await ingredientService.getAll(req.query);

    return success(res, {
      data: result.data,
      meta: result.meta,
    });
  } catch (error) {
    next(error);
  }
};
export const getIngredientById = async (req, res, next) => {
  try {
    const ingredient = await ingredientService.getById(req.params.id);

    return success(res, {
      data: ingredient,
    });
  } catch (error) {
    next(error);
  }
};
export const createIngredient = async (req, res, next) => {
  try {
    const ingredient = await ingredientService.create(req.body, req.user.id,);

    return success(res, {
      statusCode: 201,
      message: "Ingredient created successfully",
      data: ingredient,
    });
  } catch (error) {
    next(error);
  }
};
export const createIngredientsBulk = async (req, res, next) => {
  try {
    const ingredients = await ingredientService.createBulk(
      req.body,
      req.user?.id,
    );

    return success(res, {
      data: ingredients,
      status: 201,
    });
  } catch (error) {
    next(error);
  }
};
export const getIngredientWithTransactions = async (req, res, next) => {
  try {
    const result = await ingredientService.getWithTransactions(req.params.id);

    return success(res, {
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
