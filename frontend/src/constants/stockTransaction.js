export const TRANSACTION_TYPES = {
  IN: 'IN',
  OUT: 'OUT',
  COUNT: 'COUNT',
};

export const TRANSACTION_TYPE_OPTIONS = [
  { value: TRANSACTION_TYPES.IN, label: 'IN' },
  { value: TRANSACTION_TYPES.OUT, label: 'OUT' },
  { value: TRANSACTION_TYPES.COUNT, label: 'COUNT' },
];

/** UI text for each tab of the Update stock modal (Figma screens 12, 13, 14). */
export const TRANSACTION_TYPE_META = {
  [TRANSACTION_TYPES.IN]: {
    tabLabel: 'Stock IN',
    description: 'Goods arrived. Enter how much came in and it is added to stock.',
    quantityLabel: 'Received',
    notePlaceholder: 'e.g. Supplier delivery',
  },
  [TRANSACTION_TYPES.OUT]: {
    tabLabel: 'Stock OUT',
    description: 'Goods left the stockroom. Enter how much was taken and why.',
    quantityLabel: 'Taken out',
    notePlaceholder: 'e.g. Morning shift',
  },
  [TRANSACTION_TYPES.COUNT]: {
    tabLabel: 'Stock count',
    description:
      'Count what is really on the shelf. The difference is worked out and recorded for you.',
    quantityLabel: 'Actual count',
    notePlaceholder: 'e.g. End of day count',
  },
};

/**
 * Reasons offered for each type. `value` is what is sent to the API.
 * TODO(SBO-50): align values with the backend once the transaction API is defined.
 */
export const REASONS_BY_TYPE = {
  [TRANSACTION_TYPES.IN]: [
    { value: 'PURCHASE', label: 'Purchase' },
    { value: 'RETURNED', label: 'Returned' },
    { value: 'OTHER_IN', label: 'Other' },
  ],
  [TRANSACTION_TYPES.OUT]: [
    { value: 'USED', label: 'Used' },
    { value: 'EXPIRED', label: 'Expired' },
    { value: 'DAMAGED', label: 'Damaged' },
    { value: 'OTHER_OUT', label: 'Other' },
  ],
  [TRANSACTION_TYPES.COUNT]: [
    { value: 'STOCK_COUNT', label: 'Stock count' },
    { value: 'CORRECTION', label: 'Correction' },
  ],
};

export const NOTE_MAX_LENGTH = 255;
export const QUANTITY_MAX = 99999999.99;
export const QUANTITY_DECIMALS = 2;

export function getReasonLabel(reason) {
  const allReasons = Object.values(REASONS_BY_TYPE).flat();
  return allReasons.find((item) => item.value === reason)?.label ?? reason ?? '';
}
