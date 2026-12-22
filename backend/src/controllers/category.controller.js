import * as categoryService from "../services/category.service.js";
import { success, paginateMeta } from "../utils/response.js";

export const getCategories = async (req, res, next) => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;

    const { items, total } = await categoryService.getAll({
      isDeleted: req.query.is_deleted === "true",
      page,
      limit,
    });

    success(res, {
      data: items,
      meta: paginateMeta({ page, limit, total }),
    });
  } catch (error) {
    next(error);
  }
};

export const getCategory = async (req, res, next) => {
  try {
    const data = await categoryService.getById(req.params.id);
    success(res, { data });
  } catch (error) {
    next(error);
  }
};

export const createCategory = async (req, res, next) => {
  try {
    const data = await categoryService.create(req.body);
    success(res, {
      status: 201,
      message: "Category created successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const updateCategory = async (req, res, next) => {
  try {
    const data = await categoryService.update(req.params.id, req.body);
    success(res, { message: "Category updated successfully", data });
  } catch (error) {
    next(error);
  }
};

export const deleteCategory = async (req, res, next) => {
  try {
    const data = await categoryService.remove(req.params.id, req.user.id);
    success(res, { message: "Category deleted successfully", data });
  } catch (error) {
    next(error);
  }
};

export const restoreCategory = async (req, res, next) => {
  try {
    const data = await categoryService.restore(req.params.id);
    success(res, { message: "Category restored successfully", data });
  } catch (error) {
    next(error);
  }
};
