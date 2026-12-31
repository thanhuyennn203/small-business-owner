import * as categoryService from './category.service.js';
import * as ingredientService from './ingredient.service.js';
import * as stockAlertService from './stock-alert.service.js';
import * as stockTransactionService from './stock-transaction.service.js';
import AppError from '../utils/AppError.js';
import { createExcelExport, MAX_EXPORT_ROWS } from './excel-export.service.js';

const EXPORT_PAGE_SIZE = 100;
const IGNORED_PAGINATION_PARAMS = new Set(['page', 'limit']);
const STATUS_LABELS = {
  in_stock: 'In Stock',
  low_stock: 'Low Stock',
  out_of_stock: 'Out of Stock',
};
const TRANSACTION_TYPE_LABELS = {
  IN: 'Stock In',
  OUT: 'Stock Out',
  COUNT: 'Stock Count',
};
const REASON_LABELS = {
  purchase: 'Purchase',
  usage: 'Usage',
  spoiled: 'Spoiled',
  other: 'Other',
  daily_count: 'Daily Count',
  correction: 'Correction',
  deleted: 'Deleted',
};

const mapExportValues = (rows, mappings) =>
  rows.map((row) =>
    Object.fromEntries(
      Object.entries(row).map(([key, value]) => [
        key,
        mappings[key]?.[value] ?? value,
      ]),
    ),
  );

const rejectUnsupportedQuery = (query, allowedParams) => {
  const unsupported = Object.keys(query).find(
    (key) => !allowedParams.has(key) && !IGNORED_PAGINATION_PARAMS.has(key),
  );

  if (unsupported) {
    throw new AppError(`Unsupported query parameter: ${unsupported}`, 400, [
      {
        field: unsupported,
        message: `Query parameter '${unsupported}' is not supported`,
      },
    ]);
  }
};

const getIngredientRows = async (query) => {
  const firstPage = await ingredientService.getAll({
    ...query,
    page: '1',
    limit: String(EXPORT_PAGE_SIZE),
  });
  const total = firstPage.meta.total;

  if (total === 0) throw new AppError('No data to export', 400);
  if (total > MAX_EXPORT_ROWS) {
    throw new AppError('Export exceeds the 5000 row limit', 400);
  }

  const rows = [...firstPage.data];
  for (let page = 2; page <= firstPage.meta.totalPages; page += 1) {
    const result = await ingredientService.getAll({
      ...query,
      page: String(page),
      limit: String(EXPORT_PAGE_SIZE),
    });
    rows.push(...result.data);
  }

  return rows;
};

const getCategoryRows = async (isDeleted) => {
  const firstPage = await categoryService.getAll({
    isDeleted,
    page: 1,
    limit: EXPORT_PAGE_SIZE,
  });

  if (firstPage.total === 0) throw new AppError('No data to export', 400);
  if (firstPage.total > MAX_EXPORT_ROWS) {
    throw new AppError('Export exceeds the 5000 row limit', 400);
  }

  const rows = [...firstPage.items];
  const totalPages = Math.ceil(firstPage.total / EXPORT_PAGE_SIZE);
  for (let page = 2; page <= totalPages; page += 1) {
    const result = await categoryService.getAll({
      isDeleted,
      page,
      limit: EXPORT_PAGE_SIZE,
    });
    rows.push(...result.items);
  }

  return rows;
};

const getStockTransactionRows = async (query) => {
  const firstPage = await stockTransactionService.getAll({
    ...query,
    page: '1',
    limit: String(EXPORT_PAGE_SIZE),
  });
  const total = firstPage.meta.total;

  if (total === 0) throw new AppError('No data to export', 400);
  if (total > MAX_EXPORT_ROWS) {
    throw new AppError('Export exceeds the 5000 row limit', 400);
  }

  const rows = [...firstPage.data];
  for (let page = 2; page <= firstPage.meta.totalPages; page += 1) {
    const result = await stockTransactionService.getAll({
      ...query,
      page: String(page),
      limit: String(EXPORT_PAGE_SIZE),
    });
    rows.push(...result.data);
  }

  return rows;
};

const getRestockRows = async () => {
  const firstPage = await stockAlertService.getStockAlerts({
    page: '1',
    limit: String(EXPORT_PAGE_SIZE),
  });
  const total = firstPage.data.total;

  if (total === 0) throw new AppError('No data to export', 400);
  if (total > MAX_EXPORT_ROWS) {
    throw new AppError('Export exceeds the 5000 row limit', 400);
  }

  const rows = [...firstPage.data.items];
  for (let page = 2; page <= firstPage.meta.totalPages; page += 1) {
    const result = await stockAlertService.getStockAlerts({
      page: String(page),
      limit: String(EXPORT_PAGE_SIZE),
    });
    rows.push(...result.data.items);
  }

  return rows;
};

export const exportIngredients = async (query = {}) => {
  rejectUnsupportedQuery(
    query,
    new Set(['search', 'category_id', 'status', 'is_deleted']),
  );
  const ingredientRows = await getIngredientRows(query);
  const rows = mapExportValues(
    ingredientRows.map((ingredient) => ({
      ...ingredient,
      quantity: ingredient.is_deleted
        ? ingredient.last_quantity ?? ingredient.quantity
        : ingredient.quantity,
    })),
    {
      status: STATUS_LABELS,
      is_deleted: { true: 'Yes', false: 'No' },
    },
  );

  return createExcelExport({
    reportName: 'ingredients',
    worksheetName: 'Ingredients',
    filenameParts: [
      query.is_deleted === 'true' ? 'deleted' : 'active',
      ...(query.search?.trim() ? [`search-${query.search.trim()}`] : []),
      ...(query.category_id !== undefined
        ? [`category-${Number(query.category_id)}`]
        : []),
      ...(query.status ? [`status-${query.status}`] : []),
    ],
    columns: [
      { header: 'Code', key: 'code', width: 24 },
      { header: 'Name', key: 'name', width: 30 },
      { header: 'Category', key: 'category_name', width: 24 },
      {
        header: query.is_deleted === 'true' ? 'Last Quantity' : 'Quantity',
        key: 'quantity',
        width: 14,
        type: 'quantity',
        format: '0.00',
      },
      { header: 'Unit', key: 'unit', width: 14 },
      {
        header: 'Minimum Stock',
        key: 'minimum_stock',
        width: 16,
        type: 'quantity',
        format: '0.00',
      },
      { header: 'Status', key: 'status', width: 18 },
      { header: 'Deleted', key: 'is_deleted', width: 12 },
      {
        header: 'Created At',
        key: 'created_at',
        width: 22,
        type: 'date',
        format: 'yyyy-mm-dd hh:mm:ss',
      },
      {
        header: 'Updated At',
        key: 'updated_at',
        width: 22,
        type: 'date',
        format: 'yyyy-mm-dd hh:mm:ss',
      },
    ],
    rows,
  });
};

export const exportCategories = async (query = {}) => {
  rejectUnsupportedQuery(query, new Set(['is_deleted']));

  if (
    query.is_deleted !== undefined &&
    query.is_deleted !== 'true' &&
    query.is_deleted !== 'false'
  ) {
    throw new AppError('Validation failed', 400, [
      {
        field: 'is_deleted',
        message: 'is_deleted must be true or false',
      },
    ]);
  }

  const rows = mapExportValues(
    await getCategoryRows(query.is_deleted === 'true'),
    { is_deleted: { true: 'Yes', false: 'No' } },
  );
  return createExcelExport({
    reportName: 'categories',
    worksheetName: 'Categories',
    filenameParts: [query.is_deleted === 'true' ? 'deleted' : 'active'],
    columns: [
      { header: 'Code', key: 'code', width: 18 },
      { header: 'Name', key: 'name', width: 30 },
      { header: 'Description', key: 'description', width: 40 },
      {
        header: 'Active Ingredient Count',
        key: 'ingredient_count',
        width: 24,
        type: 'count',
        format: '0',
      },
      { header: 'Deleted', key: 'is_deleted', width: 12 },
      {
        header: 'Created At',
        key: 'created_at',
        width: 22,
        type: 'date',
        format: 'yyyy-mm-dd hh:mm:ss',
      },
      {
        header: 'Updated At',
        key: 'updated_at',
        width: 22,
        type: 'date',
        format: 'yyyy-mm-dd hh:mm:ss',
      },
    ],
    rows,
  });
};

export const exportStockTransactions = async (query = {}) => {
  rejectUnsupportedQuery(
    query,
    new Set(['ingredient_id', 'type', 'reason', 'from', 'to', 'sort', 'order']),
  );
  const rows = mapExportValues(await getStockTransactionRows(query), {
    type: TRANSACTION_TYPE_LABELS,
    reason: REASON_LABELS,
  });

  return createExcelExport({
    reportName: 'stock-transactions',
    worksheetName: 'Stock Transactions',
    filenameParts: [
      ...(query.ingredient_id !== undefined
        ? [`ingredient-${Number(query.ingredient_id)}`]
        : []),
      ...(query.type ? [`type-${query.type}`] : []),
      ...(query.reason ? [`reason-${query.reason}`] : []),
      ...(query.from ? [`from-${query.from}`] : []),
      ...(query.to ? [`to-${query.to}`] : []),
      `sort-${query.sort ?? 'created_at'}`,
      `order-${query.order ?? 'desc'}`,
    ],
    columns: [
      {
        header: 'Transaction ID',
        key: 'transaction_id',
        width: 16,
        type: 'count',
        format: '0',
      },
      { header: 'Ingredient Code', key: 'ingredient_code', width: 24 },
      { header: 'Ingredient Name', key: 'ingredient_name', width: 30 },
      { header: 'Type', key: 'type', width: 12 },
      {
        header: 'Quantity',
        key: 'quantity',
        width: 14,
        type: 'quantity',
        format: '0.00',
      },
      { header: 'Unit', key: 'unit', width: 14 },
      {
        header: 'Quantity Before',
        key: 'quantity_before',
        width: 18,
        type: 'quantity',
        format: '0.00',
      },
      {
        header: 'Quantity After',
        key: 'quantity_after',
        width: 18,
        type: 'quantity',
        format: '0.00',
      },
      {
        header: 'Difference',
        key: 'difference',
        width: 14,
        type: 'quantity',
        format: '0.00',
      },
      { header: 'Reason', key: 'reason', width: 16 },
      { header: 'Note', key: 'note', width: 32 },
      { header: 'User', key: 'user_name', width: 24 },
      {
        header: 'Created At',
        key: 'created_at',
        width: 22,
        type: 'date',
        format: 'yyyy-mm-dd hh:mm:ss',
      },
    ],
    rows,
  });
};

export const exportRestock = async (query = {}) => {
  rejectUnsupportedQuery(query, new Set());
  const rows = mapExportValues(await getRestockRows(), {
    status: STATUS_LABELS,
  });

  return createExcelExport({
    reportName: 'restock',
    worksheetName: 'Restock',
    columns: [
      { header: 'Ingredient Code', key: 'ingredient_code', width: 24 },
      { header: 'Ingredient Name', key: 'ingredient_name', width: 30 },
      { header: 'Status', key: 'status', width: 18 },
      {
        header: 'Quantity',
        key: 'quantity',
        width: 14,
        type: 'quantity',
        format: '0.00',
      },
      {
        header: 'Minimum Stock',
        key: 'minimum_stock',
        width: 16,
        type: 'quantity',
        format: '0.00',
      },
      { header: 'Unit', key: 'unit', width: 14 },
      { header: 'Quantity to Buy', key: 'quantity_to_buy', width: 18 },
    ],
    rows,
  });
};
