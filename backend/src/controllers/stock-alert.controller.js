import * as stockAlertService from '../services/stock-alert.service.js';
import { success } from '../utils/response.js';

export const getStockAlerts = async (req, res, next) => {
  try {
    const result = await stockAlertService.getStockAlerts(req.query);

    return success(res, {
      data: result.data,
      meta: result.meta,
    });
  } catch (error) {
    next(error);
  }
};
