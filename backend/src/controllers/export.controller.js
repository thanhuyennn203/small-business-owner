import * as exportService from '../services/export.service.js';

const sendExport = (res, { buffer, filename }) =>
  res
    .status(200)
    .set({
      'Content-Type':
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${filename}"`,
    })
    .send(buffer);

export const exportIngredients = async (req, res, next) => {
  try {
    const file = await exportService.exportIngredients(req.query);
    return sendExport(res, file);
  } catch (error) {
    return next(error);
  }
};

export const exportCategories = async (req, res, next) => {
  try {
    const file = await exportService.exportCategories(req.query);
    return sendExport(res, file);
  } catch (error) {
    return next(error);
  }
};

export const exportStockTransactions = async (req, res, next) => {
  try {
    const file = await exportService.exportStockTransactions(req.query);
    return sendExport(res, file);
  } catch (error) {
    return next(error);
  }
};

export const exportRestock = async (req, res, next) => {
  try {
    const file = await exportService.exportRestock(req.query);
    return sendExport(res, file);
  } catch (error) {
    return next(error);
  }
};
