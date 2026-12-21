import { DeleteOutlined, EditOutlined, EyeOutlined, PictureOutlined } from '@ant-design/icons';
import { Avatar, Button, Empty, Space, Table, Tag, Typography } from 'antd';
import { PAGE_SIZE_OPTIONS } from '../../../constants/pagination';
import { formatDate } from '../../../utils/formatDate';

const COLUMNS = [
  {
    title: 'Code',
    dataIndex: 'code',
    key: 'code',
    render: (code) => <Typography.Text type="secondary">{code}</Typography.Text>,
  },
  {
    title: 'Category name',
    dataIndex: 'name',
    key: 'name',
    render: (name) => (
      <Space>
        <Avatar
          shape="square"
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
            title={`Delete ${category.name}`}
            aria-label={`Delete ${category.name}`}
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
