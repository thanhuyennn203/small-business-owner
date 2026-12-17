import * as categoryService from '../services/category.service.js';
import { success } from '../utils/response.js';

export const getCategories = async (req, res, next) => {
    try {
        const categories = await categoryService.getAll();
        success(res, { data: categories});
    } catch (error) {
        next(error);
    }
};