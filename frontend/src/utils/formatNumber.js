const quantityFormatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });

export function formatQuantity(value, unit) {
  const number = Number(value);
  if (!Number.isFinite(number)) return '—';
  const text = quantityFormatter.format(number);
  return unit ? `${text} ${unit}` : text;
}

/** "+12 kg", "−2 kg" (true minus sign), "No change". */
export function formatSignedQuantity(value, unit) {
  const number = Number(value);
  if (!Number.isFinite(number)) return '—';
  if (number === 0) return 'No change';
  const sign = number > 0 ? '+' : '\u2212';
  return `${sign}${formatQuantity(Math.abs(number), unit)}`;
}
