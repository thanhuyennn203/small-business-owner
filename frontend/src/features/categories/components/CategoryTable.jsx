import { PictureOutlined } from '@ant-design/icons';
import { Avatar, Empty, Space, Table, Tag } from 'antd';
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

export function CategoryTable({ categories, meta, isLoading, onPageChange }) {
  return (
    <Table
      rowKey="id"
      columns={COLUMNS}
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