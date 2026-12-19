import { Alert, App, Button, Input, Spin, Tabs } from 'antd';
import { useState } from 'react';
import { ErrorState } from '../../../components/common/ErrorState';
import {
  NOTE_MAX_LENGTH,
  REASONS_BY_TYPE,
  TRANSACTION_TYPES,
  TRANSACTION_TYPE_META,
} from '../../../constants/stockTransaction';
import { createStockTransaction } from '../../../services/stockTransactionService';
import { getStockStatus, STOCK_STATUS, validateStockRow } from '../../../utils/stockHelpers';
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

  const rows = rowsByType[type];
  const meta = TRANSACTION_TYPE_META[type];
  const ingredientById = new Map(ingredients.map((item) => [item.id, item]));
  const selectedIds = new Set(rows.map((row) => row.ingredientId));
  const unselected = ingredients.filter((item) => !selectedIds.has(item.id));
  const toRestock = unselected.filter(
    (item) => getStockStatus(item.quantity, item.minimumStock) !== STOCK_STATUS.IN_STOCK
  );

  const errors = Object.fromEntries(
    rows.map((row) => [
      row.key,
      validateStockRow({ ...row, type, ingredient: ingredientById.get(row.ingredientId) }),
    ])
  );
  const hasErrors = Object.values(errors).some((item) => Object.keys(item).length > 0);

  const setRows = (updater) => setRowsByType((prev) => ({ ...prev, [type]: updater(prev[type]) }));

  const handleChangeRow = (key, changes) =>
    setRows((prev) => prev.map((row) => (row.key === key ? { ...row, ...changes } : row)));

  const handleRemoveRow = (key) => setRows((prev) => prev.filter((row) => row.key !== key));

  const handleAddRows = (ingredientIds) =>
    setRows((prev) => [
      ...prev.filter((row) => row.ingredientId), // replace empty placeholder rows
      ...ingredientIds.map((id) => createRow(type, id)),
    ]);

  const handleTabChange = (nextType) => {
    setType(nextType);
    setIsSubmitted(false);
    setApiError(null);
  };

  const handleConfirm = async () => {
    setIsSubmitted(true);
    setApiError(null);
    if (rows.length === 0 || hasErrors) return;

    setIsSaving(true);
    const saved = [];
    try {
      // One API call per ingredient; switch to a bulk endpoint here if the backend adds one.
      for (const row of rows) {
        const transaction = await createStockTransaction({ ...row, type, note });
        saved.push({ key: row.key, transaction });
      }
      message.success(`Stock updated: ${saved.length} ${saved.length === 1 ? 'item' : 'items'}`);
      onSuccess?.(saved.map((item) => item.transaction));
      onCancel();
    } catch (err) {
      setApiError(err);
      if (saved.length > 0) {
        const savedKeys = new Set(saved.map((item) => item.key));
        setRows((prev) => prev.filter((row) => !savedKeys.has(row.key)));
        onSuccess?.(saved.map((item) => item.transaction));
      }
      refetch(); // quantities may have changed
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

      <p className={styles.description}>{meta.description}</p>

      {apiError && (
        <Alert
          type="error"
          showIcon
          style={{ marginBottom: 16 }}
          title={apiError.message}
          description={
            apiError.errors?.length > 0 &&
            apiError.errors.map((item) => (
              <div key={`${item.field}-${item.message}`}>
                {item.field ? `${item.field}: ` : ''}
                {item.message}
              </div>
            ))
          }
        />
      )}

      <StockItemsTable
        type={type}
        rows={rows}
        ingredients={ingredients}
        errors={isSubmitted ? errors : {}}
        onChangeRow={handleChangeRow}
        onRemoveRow={handleRemoveRow}
      />

      <div className={styles.addButtons}>
        <Button type="dashed" onClick={() => handleAddRows([undefined])}>
          + Add item
        </Button>
        {type === TRANSACTION_TYPES.IN && toRestock.length > 0 && (
          <Button type="dashed" onClick={() => handleAddRows(toRestock.map((item) => item.id))}>
            + Add {toRestock.length} items to restock
          </Button>
        )}
        {type === TRANSACTION_TYPES.COUNT && unselected.length > 0 && (
          <Button type="dashed" onClick={() => handleAddRows(unselected.map((item) => item.id))}>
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
        <Button size="large" onClick={onCancel} disabled={isSaving}>
          Cancel
        </Button>
        <Button
          size="large"
          type="primary"
          loading={isSaving}
          disabled={itemCount === 0}
          onClick={handleConfirm}
        >
          Confirm {itemCount} {itemCount === 1 ? 'item' : 'items'}
        </Button>
      </div>
    </Spin>
  );
}
