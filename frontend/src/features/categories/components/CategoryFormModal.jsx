import { App, Form, Input, Modal, Space, Typography } from 'antd';
import { useState } from 'react';
import { createCategory, updateCategory } from '../../../services/categoryService';

const NAME_MAX_LENGTH = 100;
const DESCRIPTION_MAX_LENGTH = 255;

export function CategoryFormModal({ isOpen, category, onClose, onSuccess }) {
  const isEditing = Boolean(category);
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (values) => {
    setIsSaving(true);
    try {
      const payload = {
        name: values.name.trim(),
        description: values.description?.trim() || null,
      };
      if (isEditing) {
        await updateCategory(category.id, payload);
      } else {
        await createCategory(payload);
      }
      message.success(isEditing ? 'Category updated' : 'Category added');
      onSuccess();
    } catch (error) {
      const nameError = error.errors?.find(({ field }) => field === 'name');
      if (nameError) {
        form.setFields([{ name: 'name', errors: [nameError.message] }]);
      } else {
        message.error(error.message);
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      title={
        <Space orientation="vertical" size={0}>
          {isEditing ? 'Edit Category' : 'Add Category'}
          <Typography.Text type="secondary" style={{ fontWeight: 400, fontSize: 13 }}>
            {isEditing ? `Code: ${category.code}` : 'A code is created automatically after saving.'}
          </Typography.Text>
        </Space>
      }
      open={isOpen}
      okText={isEditing ? 'Save changes' : 'Add Category'}
      confirmLoading={isSaving}
      onOk={form.submit}
      onCancel={onClose}
      destroyOnHidden
    >
      <Form
        form={form}
        layout="vertical"
        preserve={false}
        initialValues={{ name: category?.name, description: category?.description }}
        onFinish={handleSubmit}
      >
        <Form.Item
          name="name"
          label="Category name"
          rules={[{ required: true, whitespace: true, message: 'Please enter a category name' }]}
        >
          <Input maxLength={NAME_MAX_LENGTH} showCount placeholder="e.g. Fruit & Toppings" />
        </Form.Item>
        <Form.Item name="description" label="Description">
          <Input.TextArea
            rows={3}
            maxLength={DESCRIPTION_MAX_LENGTH}
            showCount
            placeholder="What belongs in this category?"
          />
        </Form.Item>
      </Form>
    </Modal>
  );
}
