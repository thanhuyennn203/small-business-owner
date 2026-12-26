import * as dashboardService from '../services/dashboard.service.js';
import { success } from '../utils/response.js';

export const getStockMovement = async (req, res, next) => {
  try {
    const data = await dashboardService.getStockMovement();

    return success(res, { data });
  } catch (error) {
    next(error);
  }
};

export const getSummary = async (req, res, next) => {
  try {
    const data = await dashboardService.getDashboardSummary();
    return success(res, { data });
  } catch (error) {
    next(error);
  }
};
