import * as stockTransactionService from '../services/stock-transaction.service.js';
import { success } from '../utils/response.js';

export const getStockTransactions = async (req, res, next) => {
  try {
    const result = await stockTransactionService.getAll(req.query);
    return success(res, { data: result.data, meta: result.meta });
  } catch (error) {
    next(error);
  }
};

export const createStockTransactions = async (req, res, next) => {
  try {
    const data = await stockTransactionService.createTransactions(
      req.body,
      req.user?.id,
    );
    return success(res, {
      data,
      status: 201,
      message: `Stock ${req.body?.type} saved`,
    });
  } catch (error) {
    next(error);
  }
};

export const createStockCounts = async (req, res, next) => {
  try {
    const data = await stockTransactionService.createCounts(
      req.body,
      req.user?.id,
    );
    return success(res, { data, status: 201, message: 'Stock count saved' });
  } catch (error) {
    next(error);
  }
};
