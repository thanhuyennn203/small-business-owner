import dayjs from 'dayjs';

export const HISTORY_DATE_FORMAT = 'YYYY-MM-DD';

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/** Checks strict YYYY-MM-DD calendar date validity (rejects e.g. 2026-02-30). */
export function isValidHistoryDate(value) {
  if (typeof value !== 'string' || !ISO_DATE_REGEX.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

/** Parses a valid YYYY-MM-DD string to a dayjs instance for Ant Design DatePicker. */
export function parseHistoryDate(value) {
  return isValidHistoryDate(value) ? dayjs(value) : null;
}

/**
 * Validates Stock History From/To date filters.
 * Returns a human-readable error message or null when valid.
 */
export function validateDateRange(from, to) {
  if (from && !isValidHistoryDate(from)) {
    return 'From date must be a valid YYYY-MM-DD date.';
  }
  if (to && !isValidHistoryDate(to)) {
    return 'To date must be a valid YYYY-MM-DD date.';
  }
  if (from && to && from > to) {
    return 'From date cannot be after To date.';
  }
  return null;
}
