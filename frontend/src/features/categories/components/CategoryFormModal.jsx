import { App, Form, Input, Modal } from 'antd';
import { useState } from 'react';
import { createCategory } from '../../../services/categoryService';

const NAME_MAX_LENGTH = 100;
const DESCRIPTION_MAX_LENGTH = 255;

export function CategoryFormModal({ isOpen, onClose, onSuccess }) {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (values) => {
    setIsSaving(true);
    try {
      await createCategory({
        name: values.name.trim(),
        description: values.description?.trim() || null,
      });
      message.success('Category added');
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
      title="Add Category"
      open={isOpen}
      okText="Add Category"
      confirmLoading={isSaving}
      onOk={form.submit}
      onCancel={onClose}
      destroyOnHidden
    >
      <Form form={form} layout="vertical" preserve={false} onFinish={handleSubmit}>
        <Form.Item
          name="name"
          label="Category name"
          rules={[{ required: true, whitespace: true, message: 'Please enter a category name' }]}
        >
          <Input maxLength={NAME_MAX_LENGTH} placeholder="e.g. Fruit & Toppings" />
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