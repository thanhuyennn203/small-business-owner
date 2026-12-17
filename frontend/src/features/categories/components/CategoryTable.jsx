import { Empty, Table, Tag } from 'antd';
import { PAGE_SIZE_OPTIONS } from '../../../constants/pagination';

export function CategoryTable({ categories, meta, isLoading, onPageChange }) {
  const columns = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: 90,
      render: (id) => <Tag color="default">#{id}</Tag>,
    },
    {
      title: 'Category Name',
      dataIndex: 'name',
      key: 'name',
      render: (name) => <strong>{name}</strong>,
    },
    {
      title: 'Description',
      dataIndex: 'description',
      key: 'description',
      render: (description) => <strong>{description}</strong>,
    },
  ];

  return (
    <Table
      rowKey="id"
      columns={columns}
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
