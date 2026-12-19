import { DeleteOutlined, EditOutlined, EyeOutlined, PictureOutlined } from '@ant-design/icons';
import { Avatar, Button, Empty, Space, Table, Tag } from 'antd';
import { PAGE_SIZE_OPTIONS } from '../../../constants/pagination';
import { formatDate } from '../../../utils/formatDate';

const COLUMNS = [
  {
    title: 'Category name',
    dataIndex: 'name',
    key: 'name',
    render: (name, category) => (
      <Space>
        <Avatar
          shape="square"
          src={category.image || undefined}
          icon={<PictureOutlined />}
          style={{ backgroundColor: 'var(--color-cream)', color: 'var(--color-primary)' }}
        />
        <strong>{name}</strong>
      </Space>
    ),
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
];

export function CategoryTable({
  categories,
  meta,
  isLoading,
  onPageChange,
  onView,
  onEdit,
  onDelete,
}) {
  const actionColumn = {
    title: 'Actions',
    key: 'actions',
    render: (_, category) => {
      // A category that still has ingredients cannot be deleted
      const hasIngredients = category.ingredient_count > 0;
      const deleteLabel = hasIngredients
        ? `Cannot delete ${category.name}: it still has ingredients`
        : `Delete ${category.name}`;

      return (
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
            title={deleteLabel}
            aria-label={deleteLabel}
            disabled={hasIngredients}
            onClick={() => onDelete(category)}
          />
        </Space>
      );
    },
  };
  return (
    <Table
      rowKey="id"
      columns={[...COLUMNS, actionColumn]}
      dataSource={categories}
      loading={isLoading}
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
  );
}
