import ExcelJS from 'exceljs';
import AppError from '../utils/AppError.js';

export const MAX_EXPORT_ROWS = 5000;
const UTC_PLUS_7_MS = 7 * 60 * 60 * 1000;

const getUtcPlus7Date = (date = new Date()) =>
  new Date(date.getTime() + UTC_PLUS_7_MS).toISOString().slice(0, 10);

const toSafeFilenamePart = (value) => {
  const safeValue = String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
    .replace(/-+$/g, '');

  return safeValue || 'value';
};

const asExcelDateInUtcPlus7 = (value) => {
  if (value === null || value === undefined || value === '') return null;

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  // Excel cells do not store a timezone. Shift the UTC instant so its displayed
  // wall-clock value is UTC+7 while API and database timestamps stay unchanged.
  return new Date(date.getTime() + UTC_PLUS_7_MS);
};

export const createExcelExport = async ({
  reportName,
  worksheetName,
  columns,
  rows,
  filenameParts = [],
}) => {
  if (rows.length === 0) {
    throw new AppError('No data to export', 400);
  }

  if (rows.length > MAX_EXPORT_ROWS) {
    throw new AppError('Export exceeds the 5000 row limit', 400);
  }

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Small Business Owner';
  const worksheet = workbook.addWorksheet(worksheetName);

  worksheet.columns = columns.map(({ header, key, width }) => ({
    header,
    key,
    width,
  }));
  worksheet.views = [{ state: 'frozen', ySplit: 1 }];

  for (const [index, column] of columns.entries()) {
    const cell = worksheet.getRow(1).getCell(index + 1);
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF1677FF' },
    };

    if (column.format) {
      worksheet.getColumn(index + 1).numFmt = column.format;
    }
  }

  for (const row of rows) {
    const excelRow = {};
    for (const column of columns) {
      const value = row[column.key];
      excelRow[column.key] =
        column.type === 'date' ? asExcelDateInUtcPlus7(value) : value;
    }
    worksheet.addRow(excelRow);
  }

  worksheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: rows.length + 1, column: columns.length },
  };

  const safeParts = filenameParts.map(toSafeFilenamePart);
  const filename = `${[reportName, ...safeParts, getUtcPlus7Date()].join('-')}.xlsx`;
  return {
    filename,
    buffer: Buffer.from(await workbook.xlsx.writeBuffer()),
  };
};
