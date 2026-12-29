import { Alert, App, Button, Input, Spin, Tabs } from 'antd';
import { useState } from 'react';
import { ErrorState } from '../../../components/common/ErrorState';
import {
  MAX_ITEMS_PER_REQUEST,
  NOTE_MAX_LENGTH,
  REASONS_BY_TYPE,
  TRANSACTION_TYPES,
  TRANSACTION_TYPE_META,
} from '../../../constants/stockTransaction';
import { mapItemErrors, saveStockItems } from '../../../services/stockTransactionService';
import { STOCK_STATUS } from '../../../constants/stockStatus';
import { getStockStatus, hasValue, validateStockRow } from '../../../utils/stockHelpers';
import { useStockIngredients } from '../hooks/useStockIngredients';
import { StockItemsTable } from './StockItemsTable';
import styles from './StockTransactionModal.module.css';

const TYPES = Object.values(TRANSACTION_TYPES);

let rowKeySeed = 0;

function createRow(type, ingredientId) {
  rowKeySeed += 1;
  return {
    key: rowKeySeed,
    ingredientId,
    quantity: null,
    reason: REASONS_BY_TYPE[type][0].value,
    image: null,
    photoError: '',
    isUploading: false,
  };
}

export function StockTransactionForm({
  initialType = TRANSACTION_TYPES.IN,
  initialIngredientId,
  onCancel,
  onSuccess,
}) {
  const { message } = App.useApp();
  const { ingredients, isLoading, error, refetch } = useStockIngredients();
  const [type, setType] = useState(initialType);
  const [rowsByType, setRowsByType] = useState(() =>
    Object.fromEntries(TYPES.map((item) => [item, [createRow(item, initialIngredientId)]]))
  );
  const [note, setNote] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [apiError, setApiError] = useState(null);
  const [serverErrors, setServerErrors] = useState({}); // { [rowKey]: { field: message } }

  const rows = rowsByType[type];
  const meta = TRANSACTION_TYPE_META[type];
  const ingredientById = new Map(ingredients.map((item) => [item.id, item]));
  const selectedIds = new Set(rows.map((row) => row.ingredientId));
  const unselected = ingredients.filter((item) => !selectedIds.has(item.id));
  const toRestock = unselected.filter(
    (item) => getStockStatus(item.quantity, item.minimumStock).key !== STOCK_STATUS.IN_STOCK
  );

  const clientErrors = Object.fromEntries(
    rows.map((row) => [
      row.key,
      validateStockRow({ ...row, type, note, ingredient: ingredientById.get(row.ingredientId) }),
    ])
  );
  const hasErrors = Object.values(clientErrors).some((item) => Object.keys(item).length > 0);
  const visibleErrors = Object.fromEntries(
    rows.map((row) => [
      row.key,
      { ...serverErrors[row.key], ...(isSubmitted ? clientErrors[row.key] : {}) },
    ])
  );
  const remainingSlots = MAX_ITEMS_PER_REQUEST - rows.length;
  const isUploading = rows.some((row) => row.isUploading);

  const setRows = (updater) => setRowsByType((prev) => ({ ...prev, [type]: updater(prev[type]) }));

  const handleChangeRow = (key, changes) => {
    setServerErrors((prev) => ({ ...prev, [key]: undefined }));
    setRows((prev) => prev.map((row) => (row.key === key ? { ...row, ...changes } : row)));
  };

  const handleRemoveRow = (key) => setRows((prev) => prev.filter((row) => row.key !== key));

  const handleAddRow = () =>
    setRows((prev) =>
      prev.length < MAX_ITEMS_PER_REQUEST ? [...prev, createRow(type, undefined)] : prev
    );

  /** Bulk add: drops untouched empty rows first, then fills up to the item limit. */
  const handleAddBulkRows = (ingredientIds) =>
    setRows((prev) => {
      const kept = prev.filter((row) => row.ingredientId || hasValue(row.quantity));
      const slots = MAX_ITEMS_PER_REQUEST - kept.length;
      return [...kept, ...ingredientIds.slice(0, slots).map((id) => createRow(type, id))];
    });

  const handleTabChange = (nextType) => {
    setType(nextType);
    setIsSubmitted(false);
    setApiError(null);
    setServerErrors({});
  };

  const handleConfirm = async () => {
    setIsSubmitted(true);
    setApiError(null);
    setServerErrors({});
    if (rows.length === 0 || hasErrors || isUploading) return;

    setIsSaving(true);
    try {
      // One request for all rows: the API saves all or nothing.
      const result = await saveStockItems(
        type,
        rows.map((row) => ({ ...row, note }))
      );
      message.success(result.message || 'Stock updated');
      onSuccess?.(result.data);
      onCancel();
    } catch (err) {
      setApiError(err);
      const byIndex = mapItemErrors(err?.errors);
      setServerErrors(
        Object.fromEntries(
          Object.entries(byIndex).map(([index, fields]) => [rows[index]?.key, fields])
        )
      );
      refetch(); // stock may have changed since the modal opened
    } finally {
      setIsSaving(false);
    }
  };

  if (error) {
    return <ErrorState title="Failed to load ingredients" error={error} onRetry={refetch} />;
  }

  const itemCount = rows.length;

  return (
    <Spin spinning={isLoading && ingredients.length === 0}>
      <Tabs
        activeKey={type}
        onChange={handleTabChange}
        items={TYPES.map((item) => ({ key: item, label: TRANSACTION_TYPE_META[item].tabLabel }))}
      />

      <p className={styles.description}>
        {meta.description} Photos are optional: JPG, PNG or WebP, up to 5 MB.
      </p>

      {apiError && (
        <Alert
          type="error"
          showIcon
          style={{ marginBottom: 16 }}
          title={apiError.message}
          description={
            Object.keys(serverErrors).length > 0
              ? 'Nothing was saved. Fix the highlighted rows and try again.'
              : 'Nothing was saved.'
          }
        />
      )}

      <StockItemsTable
        type={type}
        rows={rows}
        ingredients={ingredients}
        errors={visibleErrors}
        onChangeRow={handleChangeRow}
        onRemoveRow={handleRemoveRow}
      />

      <div className={styles.addButtons}>
        <Button type="dashed" disabled={remainingSlots <= 0} onClick={handleAddRow}>
          + Add item
        </Button>
        {type === TRANSACTION_TYPES.IN && toRestock.length > 0 && (
          <Button type="dashed" onClick={() => handleAddBulkRows(toRestock.map((item) => item.id))}>
            + Add {toRestock.length} items to restock
          </Button>
        )}
        {type === TRANSACTION_TYPES.COUNT && unselected.length > 0 && (
          <Button
            type="dashed"
            onClick={() => handleAddBulkRows(unselected.map((item) => item.id))}
          >
            + Add all items ({unselected.length})
          </Button>
        )}
      </div>

      <label className={styles.noteLabel} htmlFor="stock-note">
        Note <span className={styles.noteHint}>(optional, saved for all items above)</span>
      </label>
      <Input
        id="stock-note"
        size="large"
        placeholder={meta.notePlaceholder}
        maxLength={NOTE_MAX_LENGTH}
        value={note}
        onChange={(event) => setNote(event.target.value)}
      />

      <div className={styles.footer}>
        {isUploading && <span className={styles.footerStatus}>Uploading photos…</span>}
        <Button size="large" onClick={onCancel} disabled={isSaving}>
          Cancel
        </Button>
        <Button
          size="large"
          type="primary"
          loading={isSaving}
          disabled={itemCount === 0 || isUploading}
          onClick={handleConfirm}
        >
          Confirm {itemCount} {itemCount === 1 ? 'item' : 'items'}
        </Button>
      </div>
    </Spin>
  );
}
