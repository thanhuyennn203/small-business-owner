import dayjs from 'dayjs';

export function formatDateTime(value) {
  if (!value) return '—';
  const date = dayjs(value);
  return date.isValid() ? date.format('DD MMM YYYY, HH:mm') : '—';
}
