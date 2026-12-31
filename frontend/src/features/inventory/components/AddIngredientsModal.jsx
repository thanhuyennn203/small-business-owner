import { CloseOutlined, PlusOutlined } from '@ant-design/icons';
import {
  Alert,
  AutoComplete,
  Button,
  Form,
  Input,
  InputNumber,
  Modal,
  Select,
  Typography,
} from 'antd';
import { useState } from 'react';
import { UNIT_OPTIONS } from '../../../constants/units';
import { ImageUpload } from '../../uploads/components/ImageUpload';
import styles from './AddIngredientsModal.module.css';

const NAME_MAX_LENGTH = 150;
const MAX_DECIMAL_VALUE = 99999999.99;

function isBlankIngredientRow(form, index) {
  const row = form.getFieldValue(['ingredients', index]) || {};
  return ['name', 'category_id', 'quantity', 'unit', 'image'].every((key) => {
    const value = row[key];
    return value === undefined || value === null || String(value).trim() === '';
  });
}

export function AddIngredientsModal({
  open,
  onCancel,
  onFinish,
  isSubmitting,
  form,
  categories,
  existingIngredients,
  error,
  onValuesChange,
}) {
  const ingredientRows = Form.useWatch('ingredients', form) ?? [];
  const ingredientCount = ingredientRows.filter((row) => row?.name?.trim()).length;
  const categoryOptions = categories.map((category) => ({
    value: category.id,
    label: category.name,
  }));

  const [uploadingRows, setUploadingRows] = useState(() => new Set());
  const [photoErrors, setPhotoErrors] = useState({});
  const [uploadKey, setUploadKey] = useState(0);
  const setRowUploading = (rowKey, isUploading) => {
    setUploadingRows((current) => {
      const next = new Set(current);
      if (isUploading) next.add(rowKey);
      else next.delete(rowKey);
      return next;
    });
  };

  const setRowPhotoError = (rowKey, message) => {
    setPhotoErrors((current) => ({ ...current, [rowKey]: message }));
  };

  const clearRow = (rowKey) => {
    setRowUploading(rowKey, false);
    setRowPhotoError(rowKey, '');
  };

  return (
    <Modal
      className={styles.modal}
      title="Add ingredients"
      open={open}
      mask={{ closable: false }}
      onCancel={onCancel}
      afterOpenChange={(isOpen) => {
        if (!isOpen) {
          setUploadingRows(new Set());
          setPhotoErrors({});
          setUploadKey((current) => current + 1);
        }
      }}
      width="min(64rem, calc(100vw - 2rem))"
      footer={[
        <Button key="cancel" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>,
        <Button
          key="submit"
          type="primary"
          htmlType="submit"
          form="add-ingredients-form"
          loading={isSubmitting}
          disabled={uploadingRows.size > 0}
        >
          {ingredientCount > 0
            ? `Add ${ingredientCount} ${ingredientCount === 1 ? 'ingredient' : 'ingredients'}`
            : 'Add ingredients'}
        </Button>,
      ]}
    >
      <Typography.Paragraph type="secondary" className={styles.instructions}>
        Add one or many at once. Photos: JPG, PNG or WebP, up to 2 MB.
      </Typography.Paragraph>

      {error && <Alert className={styles.error} type="error" showIcon title={error} role="alert" />}

      <Form
        id="add-ingredients-form"
        form={form}
        layout="vertical"
        onFinish={onFinish}
        onValuesChange={onValuesChange}
        requiredMark={false}
      >
        <Form.List name="ingredients">
          {(fields, { add, remove }) => (
            <>
              <div className={styles.rowsViewport}>
                <div className={styles.rowsGrid}>
                  <div className={styles.headerRow}>
                    <span className={styles.rowHeader}>#</span>
                    <span className={styles.rowHeader}>Photo</span>
                    <span className={styles.rowHeader}>
                      Name <span>*</span>
                    </span>
                    <span className={styles.rowHeader}>
                      Category <span>*</span>
                    </span>
                    <span className={styles.rowHeader}>
                      Quantity <span>*</span>
                    </span>
                    <span className={styles.rowHeader}>
                      Unit <span>*</span>
                    </span>
                    <span className={styles.rowHeader}>
                      Min.stock <span>*</span>
                    </span>
                    <span className={styles.rowHeader} aria-hidden="true" />
                  </div>

                  {fields.map((field, index) => (
                    <div className={styles.dataRow} key={field.key}>
                      <span className={styles.rowNumber}>{index + 1}</span>
                      <Form.Item className={styles.cell} name={[field.name, 'image']}>
                        <ImageUpload
                          key={`${uploadKey}-${field.key}`}
                          variant="compact"
                          purpose="ingredient"
                          label={`photo for ingredient ${index + 1}`}
                          onUploadingChange={(isUploading) =>
                            setRowUploading(field.key, isUploading)
                          }
                          onErrorChange={(message) => setRowPhotoError(field.key, message)}
                        />
                      </Form.Item>
                      <Form.Item
                        className={`${styles.cell} ${styles.fieldCell}`}
                        name={[field.name, 'name']}
                        rules={[
                          {
                            warningOnly: true,
                            validator: (_, value) => {
                              const name =
                                typeof value === 'string' ? value.trim().toLowerCase() : '';
                              if (!name) return Promise.resolve();

                              const exists = existingIngredients.some(
                                (ingredient) =>
                                  ingredient.name?.trim().toLowerCase() === name
                              );
                              const repeatsInForm = (form.getFieldValue('ingredients') || []).some(
                                (row, rowIndex) =>
                                  rowIndex !== field.name &&
                                  row?.name?.trim().toLowerCase() === name
                              );

                              return exists || repeatsInForm
                                ? Promise.reject(
                                    new Error(
                                      'An ingredient with this name already exists. You can still save it.'
                                    )
                                  )
                                : Promise.resolve();
                            },
                          },
                          {
                            validator: (_, value) => {
                              if (isBlankIngredientRow(form, field.name)) return Promise.resolve();
                              const name = typeof value === 'string' ? value.trim() : '';
                              if (!name) {
                                return Promise.reject(new Error('Ingredient name is required.'));
                              }
                              if (name.length > NAME_MAX_LENGTH) {
                                return Promise.reject(
                                  new Error(
                                    `Ingredient name must be at most ${NAME_MAX_LENGTH} characters.`
                                  )
                                );
                              }
                              return Promise.resolve();
                            },
                          },
                        ]}
                      >
                        <Input
                          placeholder="e.g. Jasmine rice"
                          aria-label={`Ingredient ${index + 1} name`}
                        />
                      </Form.Item>
                      <Form.Item
                        className={`${styles.cell} ${styles.fieldCell}`}
                        name={[field.name, 'category_id']}
                        rules={[
                          {
                            validator: (_, value) => {
                              if (isBlankIngredientRow(form, field.name)) return Promise.resolve();
                              return value !== undefined && value !== null && value !== ''
                                ? Promise.resolve()
                                : Promise.reject(new Error('Choose a category.'));
                            },
                          },
                        ]}
                      >
                        <Select
                          showSearch={{ optionFilterProp: 'label' }}
                          options={categoryOptions}
                          placeholder="Select category"
                          aria-label={`Ingredient ${index + 1} category`}
                        />
                      </Form.Item>
                      <Form.Item
                        className={`${styles.cell} ${styles.fieldCell}`}
                        name={[field.name, 'quantity']}
                        rules={[
                          {
                            validator: (_, value) => {
                              if (isBlankIngredientRow(form, field.name)) {
                                return Promise.resolve();
                              }
                              if (
                                value === undefined ||
                                value === null ||
                                String(value).trim() === ''
                              ) {
                                return Promise.reject(new Error('Enter quantity.'));
                              }
                              const quantity = Number(value);
                              const hasAtMostTwoDecimals =
                                Math.abs(quantity * 100 - Math.round(quantity * 100)) < 1e-8;
                              if (!Number.isFinite(quantity)) {
                                return Promise.reject(new Error('Enter a valid quantity.'));
                              }
                              if (quantity < 0) {
                                return Promise.reject(new Error('Quantity must be 0 or greater'));
                              }
                              if (quantity > MAX_DECIMAL_VALUE) {
                                return Promise.reject(
                                  new Error('Quantity must not exceed 99,999,999.99.')
                                );
                              }
                              if (!hasAtMostTwoDecimals) {
                                return Promise.reject(
                                  new Error('Quantity must have at most 2 decimal places.')
                                );
                              }
                              return Promise.resolve();
                            },
                          },
                        ]}
                      >
                        <InputNumber
                          step={1}
                          placeholder="0"
                          className={styles.amount}
                          aria-label={`Ingredient ${index + 1} quantity`}
                        />
                      </Form.Item>
                      <Form.Item
                        className={`${styles.cell} ${styles.fieldCell}`}
                        name={[field.name, 'unit']}
                        rules={[
                          {
                            validator: (_, value) => {
                              if (isBlankIngredientRow(form, field.name)) return Promise.resolve();
                              const unit = typeof value === 'string' ? value.trim() : '';
                              if (!unit) return Promise.reject(new Error('Unit is required.'));
                              return unit.length <= 20
                                ? Promise.resolve()
                                : Promise.reject(new Error('Unit must be at most 20 characters.'));
                            },
                          },
                        ]}
                      >
                        <AutoComplete
                          options={UNIT_OPTIONS}
                          showSearch={{
                            filterOption: (input, option) =>
                              (option?.value ?? '').toLowerCase().includes(input.toLowerCase()),
                          }}
                          aria-label={`Ingredient ${index + 1} unit`}
                        />
                      </Form.Item>
                      <Form.Item
                        className={`${styles.cell} ${styles.fieldCell}`}
                        name={[field.name, 'minimum_stock']}
                        rules={[
                          {
                            validator: (_, value) =>
                              isBlankIngredientRow(form, field.name)
                                ? Promise.resolve()
                                : value === undefined || value === null
                                  ? Promise.reject(new Error('Enter minimum stock.'))
                                  : !Number.isFinite(Number(value)) || Number(value) < 0
                                    ? Promise.reject(
                                        new Error('Minimum stock must be 0 or greater')
                                      )
                                    : Number(value) > MAX_DECIMAL_VALUE
                                      ? Promise.reject(
                                          new Error('Minimum stock must not exceed 99,999,999.99.')
                                        )
                                      : Math.abs(value * 100 - Math.round(value * 100)) < 1e-8
                                        ? Promise.resolve()
                                        : Promise.reject(
                                            new Error('Minimum stock must use at most 2 decimals.')
                                          ),
                          },
                        ]}
                      >
                        <InputNumber
                          step={1}
                          placeholder="0"
                          className={styles.amount}
                          aria-label={`Ingredient ${index + 1} minimum stock`}
                        />
                      </Form.Item>
                      <Button
                        aria-label={`Remove ingredient ${index + 1}`}
                        icon={<CloseOutlined />}
                        type="text"
                        danger
                        disabled={fields.length === 1}
                        onClick={() => {
                          clearRow(field.key);
                          remove(field.name);
                        }}
                      />
                      {photoErrors[field.key] && (
                        <span className={styles.photoError} role="alert">
                          Photo: {photoErrors[field.key]}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className={styles.footer}>
                <Button
                  variant="dashed"
                  icon={<PlusOutlined />}
                  onClick={() => add({ minimum_stock: 0 })}
                >
                  Add row
                </Button>
              </div>
            </>
          )}
        </Form.List>
      </Form>
    </Modal>
  );
}
