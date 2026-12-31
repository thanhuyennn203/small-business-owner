import ExcelJS from 'exceljs';
import pool from '../config/db.js';
import AppError from '../utils/AppError.js';
import { createBulk } from './ingredient.service.js';

const headers = [
  'Ingredient Name',
  'Category Code',
  'Initial Quantity',
  'Unit',
  'Minimum Stock',
];
const legacyHeaders = [
  'name',
  'category_code',
  'quantity',
  'unit',
  'minimum_stock',
];
const templateExampleRow = ['Example ingredient', 'COF-001', 0, 'kg', 0];
const worksheetName = 'Ingredients';
const maxFileSize = 5 * 1024 * 1024;

const isEmptyCellValue = (value) =>
  value === null ||
  value === undefined ||
  (typeof value === 'string' && value.trim() === '');

const normalizeCellValue = (value) => {
  if (value && typeof value === 'object' && Array.isArray(value.richText)) {
    return value.richText.map((part) => part.text ?? '').join('');
  }
  return value;
};

const isTemplateExampleRow = (row) => {
  const matchesExampleCells = templateExampleRow.every(
    (expectedValue, index) =>
      normalizeCellValue(row.getCell(index + 1).value) === expectedValue,
  );
  if (!matchesExampleCells) return false;

  const hasExtraValues = row.values
    .slice(templateExampleRow.length + 1)
    .some((value) => !isEmptyCellValue(value));

  return !hasExtraValues;
};

export const createIngredientImportTemplate = async () => {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet(worksheetName);

  worksheet.addRow(headers);
  worksheet.addRow(templateExampleRow);

  return workbook.xlsx.writeBuffer();
};

const parseWorkbookRows = async (buffer) => {
  if (!buffer) {
    throw new AppError('A .xlsx file is required', 400);
  }

  if (
    buffer.length > maxFileSize ||
    buffer.length < 4 ||
    buffer.toString('ascii', 0, 2) !== 'PK'
  ) {
    throw new AppError('The uploaded file is not a readable .xlsx file', 400);
  }

  const workbook = new ExcelJS.Workbook();

  try {
    await workbook.xlsx.load(buffer);
  } catch {
    throw new AppError('The uploaded file is not a readable .xlsx file', 400);
  }

  const worksheet = workbook.worksheets[0];
  if (!worksheet) {
    throw new AppError('The uploaded workbook is empty', 400);
  }

  const headerRow = worksheet.getRow(1);
  const actualHeaders = headers.map((_, index) =>
    String(headerRow.getCell(index + 1).text ?? '').trim(),
  );
  const hasExtraHeaders = headerRow.values
    .slice(headers.length + 1)
    .some((value) => value !== null && value !== undefined && value !== '');

  const matchesHeaders = (expected) =>
    actualHeaders.every((header, index) => header === expected[index]);

  if (
    hasExtraHeaders ||
    (!matchesHeaders(headers) && !matchesHeaders(legacyHeaders))
  ) {
    throw new AppError(
      `Spreadsheet headers must be: ${headers.join(', ')} (legacy headers are also supported)`,
      400,
    );
  }

  const rows = [];
  for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber++) {
    const row = worksheet.getRow(rowNumber);
    const hasValues = row.values
      .slice(1)
      .some((value) => !isEmptyCellValue(value));

    if (!hasValues || isTemplateExampleRow(row)) continue;

    rows.push({
      rowNumber,
      values: {
        name: row.getCell(1).value,
        category_code: row.getCell(2).value,
        quantity: row.getCell(3).value,
        unit: row.getCell(4).value,
        minimum_stock: row.getCell(5).value,
      },
    });
  }

  if (rows.length === 0) {
    throw new AppError('The spreadsheet contains no ingredient rows', 400);
  }

  if (rows.length > 100) {
    throw new AppError(
      'The spreadsheet cannot contain more than 100 rows',
      400,
    );
  }

  return rows;
};

const mapBulkErrorsToSpreadsheet = (errors, rows, categoryIssues) =>
  errors.map((error) => {
    const match = /^ingredients\[(\d+)\]\.(.+)$/.exec(error.field ?? '');
    if (!match) return error;

    const ingredientIndex = Number(match[1]);
    const sourceRow = rows[ingredientIndex];
    if (!sourceRow) return error;

    const sourceField = match[2];
    const column =
      sourceField === 'category_id' ? 'category_code' : sourceField;
    const categoryIssue =
      sourceField === 'category_id'
        ? categoryIssues.get(ingredientIndex)
        : undefined;

    return {
      field: `row ${sourceRow.rowNumber}.${column}`,
      row: sourceRow.rowNumber,
      column,
      message: categoryIssue?.message ?? error.message,
    };
  });

export const importIngredientsFromWorkbook = async (buffer, userId) => {
  const rows = await parseWorkbookRows(buffer);
  const categoryCodes = [
    ...new Set(
      rows
        .map(({ values }) =>
          typeof values.category_code === 'string'
            ? values.category_code.trim().toUpperCase()
            : '',
        )
        .filter(Boolean),
    ),
  ];

  let categories = [];
  if (categoryCodes.length > 0) {
    const placeholders = categoryCodes.map(() => '?').join(', ');
    [categories] = await pool.query(
      `SELECT id, code, is_deleted
       FROM categories
       WHERE code IN (${placeholders})`,
      categoryCodes,
    );
  }

  const categoriesByCode = new Map(
    categories.map((category) => [category.code.toUpperCase(), category]),
  );
  const categoryIssues = new Map();
  const ingredients = rows.map(({ values }, index) => {
    const categoryCode =
      typeof values.category_code === 'string'
        ? values.category_code.trim().toUpperCase()
        : '';
    const category = categoriesByCode.get(categoryCode);

    if (!categoryCode || !category || category.is_deleted) {
      categoryIssues.set(index, {
        message:
          typeof values.category_code !== 'string' &&
          values.category_code !== null &&
          values.category_code !== undefined
            ? 'Category code must be text'
            : !categoryCode
              ? 'Category code is required'
              : !category
                ? 'Category code not found'
                : 'Category is deleted',
      });
    }

    return {
      name: values.name,
      category_id: category && !category.is_deleted ? category.id : null,
      quantity: values.quantity,
      unit: values.unit,
      minimum_stock: values.minimum_stock,
    };
  });

  try {
    return await createBulk({ ingredients }, userId);
  } catch (error) {
    if (
      error instanceof AppError &&
      Array.isArray(error.errors) &&
      error.errors.length > 0
    ) {
      throw new AppError(
        error.message,
        error.statusCode,
        mapBulkErrorsToSpreadsheet(error.errors, rows, categoryIssues),
      );
    }

    throw error;
  }
};
