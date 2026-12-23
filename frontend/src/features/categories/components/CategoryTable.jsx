import {
  DeleteOutlined,
  EditOutlined,
  EyeOutlined,
  PictureOutlined,
  RightOutlined,
} from '@ant-design/icons';
import { Avatar, Button, ConfigProvider, Empty, Space, Table, Tag, Typography } from 'antd';
import { useState } from 'react';
import { PAGE_SIZE_OPTIONS } from '../../../constants/pagination';
import { formatDate } from '../../../utils/formatDate';
import { CategoryIngredientsPreview } from './CategoryIngredientsPreview';

// The opened row sits on the page color, as in the mockup
const tableTheme = {
  components: {
    Table: { rowExpandedBg: 'var(--color-surface-page)' },
  },
};

const nameButtonStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: 10,
  padding: 0,
  border: 'none',
  background: 'none',
  font: 'inherit',
  color: 'inherit',
  textAlign: 'left',
  cursor: 'pointer',
};

export function CategoryTable({
  categories,
  meta,
  isLoading,
  onPageChange,
  onView,
  onEdit,
  onDelete,
}) {
  // Only one category is open at a time
  const [openId, setOpenId] = useState(null);

  const toggle = (id) => setOpenId((current) => (current === id ? null : id));

  const columns = [
    {
      title: 'Code',
      dataIndex: 'code',
      key: 'code',
      width: 110,
      render: (code) => <Typography.Text type="secondary">{code}</Typography.Text>,
    },
    {
      title: 'Category name',
      dataIndex: 'name',
      key: 'name',
      render: (name, category) => {
        const isOpen = openId === category.id;
        return (
          <button
            type="button"
            style={nameButtonStyle}
            aria-expanded={isOpen}
            onClick={() => toggle(category.id)}
          >
            <RightOutlined rotate={isOpen ? 90 : 0} style={{ fontSize: 12, marginRight: 15 }} />
            <Avatar
              shape="square"
              icon={<PictureOutlined />}
              style={{ backgroundColor: 'var(--color-cream)', color: 'var(--color-primary)' }}
            />
            <strong>{name}</strong>
          </button>
        );
      },
    },
    {
      title: 'Ingredients in use',
      dataIndex: 'ingredient_count',
      key: 'ingredient_count',
      render: (count) => <Tag>{count ?? 0} items</Tag>,
    },
    {
      title: 'Created',
      dataIndex: 'created_at',
      key: 'created_at',
      render: formatDate,
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, category) => (
        <Space>
          <Button
            icon={<EyeOutlined />}
            title={`View ${category.name}`}
            aria-label={`View ${category.name}`}
            onClick={() => onView(category)}
          />
          <Button
            icon={<EditOutlined />}
            title={`Edit ${category.name}`}
            aria-label={`Edit ${category.name}`}
            onClick={() => onEdit(category)}
          />
          <Button
            danger
            icon={<DeleteOutlined />}
            title={`Delete ${category.name}`}
            aria-label={`Delete ${category.name}`}
            onClick={() => onDelete(category)}
          />
        </Space>
      ),
    },
  ];

  return (
    <ConfigProvider theme={tableTheme}>
      <Table
        rowKey="id"
        columns={columns}
        dataSource={categories}
        loading={isLoading}
        expandable={{
          expandedRowKeys: openId ? [openId] : [],
          showExpandColumn: false,
          expandedRowRender: (category) => (
            <CategoryIngredientsPreview category={category} onViewAll={() => onView(category)} />
          ),
        }}
        locale={{
          emptyText: <Empty description="No categories found" />,
        }}
        pagination={{
          current: meta.page,
          pageSize: meta.limit,
          total: meta.total,
          showSizeChanger: true,
          pageSizeOptions: PAGE_SIZE_OPTIONS,
          showTotal: (total, range) => `Showing ${range[0]}-${range[1]} of ${total} categories`,
          onChange: onPageChange,
        }}
      />
    </ConfigProvider>
  );
}
