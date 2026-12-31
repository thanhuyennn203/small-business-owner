import { CloseOutlined } from '@ant-design/icons';
import { Button, Input, InputNumber, Select } from 'antd';
import {
  NOTE_MAX_LENGTH,
  REASONS,
  REASONS_BY_TYPE,
  TRANSACTION_TYPES,
  TRANSACTION_TYPE_META,
} from '../../../constants/stockTransaction';
import { formatQuantity } from '../../../utils/formatNumber';
import { calcNewQuantity, roundQuantity } from '../../../utils/stockHelpers';
import { ImageUpload } from '../../uploads/components/ImageUpload';
import { SignedQuantity } from './SignedQuantity';
import styles from './StockTransactionModal.module.css';

function FieldError({ message }) {
  return message ? (
    <div className={styles.fieldError} role="alert">
      {message}
    </div>
  ) : null;
}

// Photo tips from the mockup: shown under the ingredient until a photo is added
const PHOTO_TIPS = {
  [REASONS.PURCHASE]: 'Tip: add a photo of the receipt or delivery note.',
  [REASONS.SPOILED]: 'Tip: add a photo of the spoiled goods.',
};

export function StockItemsTable({ type, rows, ingredients, errors, onChangeRow, onRemoveRow }) {
  const ingredientById = new Map(ingredients.map((item) => [item.id, item]));
  const selectedIds = new Set(rows.map((row) => row.ingredientId).filter(Boolean));
  const reasonOptions = REASONS_BY_TYPE[type];

  return (
    <div className={styles.itemsTable}>
      <div className={styles.headerRow}>
        <span>
          Ingredient<span className={styles.required}>*</span>
        </span>
        <span>In stock</span>
        <span>
          {TRANSACTION_TYPE_META[type].quantityLabel}
          <span className={styles.required}>*</span>
        </span>
        <span>
          Reason<span className={styles.required}>*</span>
        </span>

        <span>Difference</span>
        <span>New stock</span>
        <span>Note</span>
        <span>Photo</span>
        <span />
      </div>

      {rows.length === 0 && <div className={styles.emptyRows}>Add an item to get started.</div>}

      {rows.map((row, index) => {
        const ingredient = ingredientById.get(row.ingredientId);
        const rowErrors = errors[row.key] ?? {};
        const newQuantity = ingredient
          ? calcNewQuantity(type, ingredient.quantity, row.quantity)
          : null;
        const hasPreview = newQuantity !== null;
        const photoTip =
          ingredient && !row.image && !row.photoError ? PHOTO_TIPS[row.reason] : null;

        return (
          <div key={row.key} className={styles.row}>
            <div>
              <Select
                style={{ width: '100%' }}
                size="large"
                placeholder="Select ingredient"
                aria-label={`Ingredient, row ${index + 1}`}
                value={row.ingredientId}
                status={rowErrors.ingredientId ? 'error' : undefined}
                showSearch={{ optionFilterProp: ['label', 'code'] }}
                popupMatchSelectWidth={320}
                options={ingredients.map((item) => ({
                  value: item.id,
                  label: item.name,
                  code: item.code,
                  disabled: selectedIds.has(item.id) && item.id !== row.ingredientId,
                }))}
                optionRender={({ data }) => (
                  <div>
                    <div>{data.label}</div>
                    <div className={styles.ingredientCode}>{data.code}</div>
                  </div>
                )}
                onChange={(value) => onChangeRow(row.key, { ingredientId: value })}
              />
              {ingredient && <div className={styles.ingredientCode}>{ingredient.code}</div>}
              <FieldError message={rowErrors.ingredientId} />
              {photoTip && <div className={styles.photoTip}>{photoTip}</div>}
            </div>

            <div className={styles.cellText}>
              {ingredient ? formatQuantity(ingredient.quantity, ingredient.unit) : '—'}
            </div>

            <div>
              <InputNumber
                style={{ width: '100%' }}
                size="large"
                min={0}
                placeholder={type === TRANSACTION_TYPES.COUNT ? 'Counted' : 'Amount'}
                aria-label={`${TRANSACTION_TYPE_META[type].quantityLabel}, row ${index + 1}`}
                value={row.quantity}
                status={rowErrors.quantity ? 'error' : undefined}
                onChange={(value) => onChangeRow(row.key, { quantity: value })}
              />
              <FieldError message={rowErrors.quantity} />
            </div>

            <div>
              <Select
                style={{ width: '100%' }}
                size="large"
                placeholder="Reason"
                aria-label={`Reason, row ${index + 1}`}
                value={row.reason}
                status={rowErrors.reason ? 'error' : undefined}
                options={reasonOptions}
                onChange={(value) => onChangeRow(row.key, { reason: value })}
              />
              <FieldError message={rowErrors.reason} />
            </div>

            <div className={styles.cellText}>
              {hasPreview && newQuantity >= 0 ? (
                <SignedQuantity
                  value={roundQuantity(newQuantity - ingredient.quantity)}
                  unit={ingredient.unit}
                />
              ) : (
                '--'
              )}
            </div>

            <div className={styles.newStock}>
              {hasPreview && newQuantity >= 0
                ? formatQuantity(newQuantity, ingredient.unit)
                : '--'}
            </div>

            <div>
              <Input.TextArea
                size="large"
                autoSize={{ minRows: 1, maxRows: 3 }}
                placeholder="Note (optional)"
                aria-label={`Note, row ${index + 1}`}
                maxLength={NOTE_MAX_LENGTH}
                value={row.note}
                status={rowErrors.note ? 'error' : undefined}
                onChange={(event) => onChangeRow(row.key, { note: event.target.value })}
              />
              <FieldError message={rowErrors.note} />
            </div>
            {/* Photo: optional, a problem here never blocks saving */}
            <div className={styles.photoCell}>
              <ImageUpload
                variant="compact"
                emptyLabel="Add photo"
                purpose="transaction"
                maxSizeMb={5}
                label={`photo, row ${index + 1}`}
                value={row.image ?? null}
                onChange={(image) => onChangeRow(row.key, { image, photoError: '' })}
                onUploadingChange={(isUploading) => onChangeRow(row.key, { isUploading })}
                onErrorChange={(photoError) => onChangeRow(row.key, { photoError })}
              />
              <FieldError message={row.photoError ? `Photo: ${row.photoError}` : rowErrors.image} />
            </div>

            <div className={styles.cellText}>
              <Button
                type="text"
                aria-label="Remove item"
                icon={<CloseOutlined />}
                onClick={() => onRemoveRow(row.key)}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
