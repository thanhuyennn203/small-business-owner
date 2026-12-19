import dayjs from 'dayjs' ;

// Change 2026-12-01T02:00:00.000Z to 01 Dec 2026
export function formatDate(value) {
  return value ? dayjs(value).format('DD MMM YYYY') : '—';
}