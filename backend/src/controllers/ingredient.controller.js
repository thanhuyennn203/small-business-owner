import * as ingredientService from '../services/ingredient.service.js';
import * as ingredientImportService from '../services/ingredient-import.service.js';
import { success } from '../utils/response.js';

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
    const ingredient = await ingredientService.create(req.body, req.user?.id);

    return success(res, {
      data: ingredient,
      status: 201,
      message: 'Ingredient created',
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
export const getIngredientImportTemplate = async (req, res, next) => {
  try {
    const buffer =
      await ingredientImportService.createIngredientImportTemplate();

    res.set({
      'Content-Type':
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition':
        'attachment; filename="ingredient-import-template.xlsx"',
    });

    return res.status(200).send(buffer);
  } catch (error) {
    next(error);
  }
};
export const importIngredients = async (req, res, next) => {
  try {
    const ingredients =
      await ingredientImportService.importIngredientsFromWorkbook(
        req.file?.buffer,
        req.user?.id,
      );

    return success(res, {
      data: ingredients,
      message: 'Ingredients imported',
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
export const updateIngredient = async (req, res, next) => {
  try {
    const ingredient = await ingredientService.update(
      req.params.id,
      req.body,
      req.user?.id,
    );

    return success(res, {
      data: ingredient,
      message: 'Ingredient updated',
      status: 200,
    });
  } catch (error) {
    next(error);
  }
};
export const deleteIngredient = async (req, res, next) => {
  try {
    const ingredient = await ingredientService.remove(
      req.params.id,
      req.user?.id,
    );

    return success(res, {
      data: ingredient,
      message: 'Ingredient deleted',
      status: 200,
    });
  } catch (error) {
    next(error);
  }
};
export const restoreIngredient = async (req, res, next) => {
  try {
    const ingredient = await ingredientService.restore(
      req.params.id,
      req.user?.id,
    );

    return success(res, {
      data: ingredient,
      message: 'Ingredient restored',
      status: 200,
    });
  } catch (error) {
    next(error);
  }
};
