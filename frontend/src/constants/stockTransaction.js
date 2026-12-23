/** Rules from docs/api/features/stock-transactions.md */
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
    notePlaceholder: 'e.g. Delivery from Supplier A',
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

export const REASONS = {
  PURCHASE: 'purchase',
  USAGE: 'usage',
  SPOILED: 'spoiled',
  OTHER: 'other',
  DAILY_COUNT: 'daily_count',
  CORRECTION: 'correction',
  DELETED: 'deleted', // written by the server only
};

export const REASON_LABELS = {
  [REASONS.PURCHASE]: 'Purchase',
  [REASONS.USAGE]: 'Usage',
  [REASONS.SPOILED]: 'Spoiled',
  [REASONS.OTHER]: 'Other',
  [REASONS.DAILY_COUNT]: 'Daily count',
  [REASONS.CORRECTION]: 'Correction',
  [REASONS.DELETED]: 'Deleted',
};

const toOptions = (values) => values.map((value) => ({ value, label: REASON_LABELS[value] }));

/** Reasons a client may send, per type. The first one is the default. */
export const REASONS_BY_TYPE = {
  [TRANSACTION_TYPES.IN]: toOptions([REASONS.PURCHASE, REASONS.OTHER]),
  [TRANSACTION_TYPES.OUT]: toOptions([REASONS.USAGE, REASONS.SPOILED, REASONS.OTHER]),
  [TRANSACTION_TYPES.COUNT]: toOptions([REASONS.DAILY_COUNT, REASONS.CORRECTION]),
};

/** Every reason that can appear in history (includes server-only `deleted`). */
export const ALL_REASON_OPTIONS = toOptions(Object.values(REASONS));

/** Reasons allowed when filtering Stock History by type (OUT includes server-only `deleted`). */
export const HISTORY_REASONS_BY_TYPE = {
  [TRANSACTION_TYPES.IN]: toOptions([REASONS.PURCHASE, REASONS.OTHER]),
  [TRANSACTION_TYPES.OUT]: toOptions([
    REASONS.USAGE,
    REASONS.SPOILED,
    REASONS.OTHER,
    REASONS.DELETED,
  ]),
  [TRANSACTION_TYPES.COUNT]: toOptions([REASONS.DAILY_COUNT, REASONS.CORRECTION]),
};

export function getHistoryReasonOptions(type) {
  return HISTORY_REASONS_BY_TYPE[type] ?? ALL_REASON_OPTIONS;
}

export function isReasonValidForType(type, reason) {
  if (!reason) return true;
  return getHistoryReasonOptions(type).some((option) => option.value === reason);
}

export const HISTORY_SORT = {
  CREATED_AT: 'created_at',
  INGREDIENT_NAME: 'ingredient_name',
};

export const SORT_ORDER = {
  ASC: 'asc',
  DESC: 'desc',
};

export const MAX_ITEMS_PER_REQUEST = 100;
export const NOTE_MAX_LENGTH = 255;
export const QUANTITY_MAX = 99999999.99;
export const QUANTITY_DECIMALS = 2;

export function getReasonLabel(reason) {
  return REASON_LABELS[reason] ?? reason ?? '';
}
