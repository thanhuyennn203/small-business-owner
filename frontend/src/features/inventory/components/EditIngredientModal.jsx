import { Alert, AutoComplete, Button, Form, Input, InputNumber, Modal, Select } from 'antd';
import { useEffect, useState } from 'react';
import { formatQuantity } from '../../../utils/stockHelpers';
import { ImageUpload } from '../../uploads/components/ImageUpload';
import { UNIT_OPTIONS } from '../../../constants/units';
import styles from './EditIngredientModal.module.css';

const NAME_MAX_LENGTH = 150;

function RequiredLabel({ children }) {
  return (
    <span>
      {children}{' '}
      <span className={styles.required} aria-hidden="true">
        *
      </span>
    </span>
  );
}

export function EditIngredientModal({
  open,
  ingredient,
  categories,
  form,
  error,
  isSubmitting,
  onCancel,
  onFinish,
}) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadKey, setUploadKey] = useState(0);
  const selectedUnit = Form.useWatch('unit', form);

  useEffect(() => {
    if (!open || !ingredient) return;

    form.resetFields();
    form.setFieldsValue({
      name: ingredient.name,
      category_id: ingredient.category_id,
      quantity: Number(ingredient.quantity),
      unit: ingredient.unit,
      minimum_stock: Number(ingredient.minimum_stock),
      image: ingredient.image ?? null,
    });
  }, [open, ingredient, form]);

  const categoryOptions = categories
    .filter((category) => !category.is_deleted)
    .map((category) => ({ value: category.id, label: category.name }));
  const unitOptions =
    ingredient?.unit && !UNIT_OPTIONS.some((option) => option.value === ingredient.unit)
      ? [...UNIT_OPTIONS, { value: ingredient.unit, label: ingredient.unit }]
      : UNIT_OPTIONS;
  const unitChangedWithStock =
    Number(ingredient?.quantity) > 0 &&
    typeof selectedUnit === 'string' &&
    selectedUnit.trim() !== ingredient.unit;

  return (
    <Modal
      className={styles.modal}
      title="Edit ingredient"
      open={open}
      forceRender
      onCancel={onCancel}
      afterOpenChange={(isOpen) => {
        if (!isOpen) {
          setIsUploading(false);
          setUploadKey((current) => current + 1);
        }
      }}
      width="min(28rem, calc(100vw - 2rem))"
      footer={[
        <Button key="cancel" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>,
        <Button
          key="submit"
          type="primary"
          htmlType="submit"
          form="edit-ingredient-form"
          loading={isSubmitting}
          disabled={isUploading}
        >
          Save changes
        </Button>,
      ]}
    >
      {error && <Alert className={styles.error} type="error" showIcon title={error} role="alert" />}

      <Form
        id="edit-ingredient-form"
        form={form}
        layout="vertical"
        onFinish={onFinish}
        requiredMark={false}
        preserve={false}
      >
        <Form.Item
          label={<RequiredLabel>Name</RequiredLabel>}
          name="name"
          required
          rules={[
            {
              validator: (_, value) => {
                const name = typeof value === 'string' ? value.trim() : '';
                if (!name) {
                  return Promise.reject(new Error('Ingredient name is required.'));
                }
                if (name.length > NAME_MAX_LENGTH) {
                  return Promise.reject(
                    new Error(`Ingredient name must be at most ${NAME_MAX_LENGTH} characters.`)
                  );
                }
                return Promise.resolve();
              },
            },
          ]}
        >
          <Input autoFocus />
        </Form.Item>
        <Form.Item
          label={<RequiredLabel>Category</RequiredLabel>}
          name="category_id"
          required
          rules={[{ required: true, message: 'Choose a category.' }]}
        >
          <Select showSearch={{ optionFilterProp: 'label' }} options={categoryOptions} />
        </Form.Item>
        <div className={styles.stockRow}>
          <Form.Item
            label={<RequiredLabel>Quantity</RequiredLabel>}
            name="quantity"
            required
            rules={[{ required: true, message: 'Quantity is required.' }]}
          >
            <InputNumber className={styles.fullWidth} min={0} disabled />
          </Form.Item>
          <Form.Item
            label={<RequiredLabel>Unit</RequiredLabel>}
            name="unit"
            required
            rules={[
              {
                validator: (_, value) => {
                  const unit = typeof value === 'string' ? value.trim() : '';
                  if (!unit) {
                    return Promise.reject(new Error('Unit is required.'));
                  }
                  if (unit.length > 20) {
                    return Promise.reject(new Error('Unit must be at most 20 characters.'));
                  }
                  return Promise.resolve();
                },
              },
            ]}
          >
            <AutoComplete
              options={unitOptions}
              showSearch={{
                filterOption: (input, option) =>
                  String(option?.label ?? '')
                    .toLowerCase()
                    .includes(input.toLowerCase()),
              }}
            />
          </Form.Item>
          <Form.Item
            label={<RequiredLabel>Minimum stock</RequiredLabel>}
            name="minimum_stock"
            validateFirst
            required
            rules={[
              { required: true, message: 'Enter minimum stock.' },
              {
                validator: (_, value) => {
                  const minimumStock = Number(value);
                  if (
                    value === undefined ||
                    value === null ||
                    !Number.isFinite(minimumStock) ||
                    minimumStock < 0
                  ) {
                    return Promise.reject(new Error('Minimum stock must be 0 or greater'));
                  }
                  if (Math.abs(minimumStock * 100 - Math.round(minimumStock * 100)) >= 1e-8) {
                    return Promise.reject(new Error('Use at most 2 decimal places.'));
                  }
                  return Promise.resolve();
                },
              },
            ]}
          >
            <InputNumber className={styles.fullWidth} step={1} />
          </Form.Item>
        </div>

        {unitChangedWithStock && (
          <Alert
            className={styles.unitWarning}
            type="warning"
            showIcon
            message="Changing the unit will not convert the quantity."
            description={`The stock will remain ${formatQuantity(ingredient.quantity)} ${ingredient.unit}, now labeled as ${selectedUnit.trim()}.`}
          />
        )}

        <Form.Item name="image" label="Image">
          <ImageUpload
            key={uploadKey}
            purpose="ingredient"
            label="ingredient image"
            onUploadingChange={setIsUploading}
          />
        </Form.Item>

        <p className={styles.note}>
          Quantity is locked when editing. Use Update stock so the history stays accurate.
        </p>
      </Form>
    </Modal>
  );
}
