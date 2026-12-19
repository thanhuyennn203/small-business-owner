import { Avatar, Empty, Space, Table } from 'antd';
import { PAGE_SIZE_OPTIONS } from '../../../constants/pagination';
import { getReasonLabel, TRANSACTION_TYPE_OPTIONS } from '../../../constants/stockTransaction';
import { formatDateTime } from '../../../utils/formatDate';
import { formatQuantity } from '../../../utils/formatNumber';
import { SignedQuantity } from './SignedQuantity';
import styles from './StockHistory.module.css';
import { TransactionTypeTag } from './TransactionTypeTag';

function getInitials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('');
}

export function TransactionTable({
  transactions,
  meta,
  isLoading,
  ingredients,
  filters,
  onFiltersChange,
  onPageChange,
}) {
  const columns = [
    {
      title: 'Date & time',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 170,
      render: (value) => <span className={styles.muted}>{formatDateTime(value)}</span>,
    },
    {
      title: 'Ingredient',
      dataIndex: 'ingredientName',
      key: 'ingredientId',
      filters: ingredients.map((item) => ({ text: item.name, value: item.id })),
      filterSearch: true,
      filterMultiple: false,
      filteredValue: filters.ingredientId ? [filters.ingredientId] : null,
      render: (value) => <span className={styles.strong}>{value}</span>,
    },
    {
      title: 'Type',
      dataIndex: 'type',
      key: 'type',
      width: 100,
      filters: TRANSACTION_TYPE_OPTIONS.map((item) => ({ text: item.label, value: item.value })),
      filterMultiple: false,
      filteredValue: filters.type ? [filters.type] : null,
      render: (value) => <TransactionTypeTag type={value} />,
    },
    {
      title: 'Before',
      dataIndex: 'quantityBefore',
      key: 'quantityBefore',
      render: (value, record) => (
        <span className={styles.muted}>{formatQuantity(value, record.unit)}</span>
      ),
    },
    {
      title: 'After',
      dataIndex: 'quantityAfter',
      key: 'quantityAfter',
      render: (value, record) => formatQuantity(value, record.unit),
    },
    {
      title: 'Difference',
      dataIndex: 'difference',
      key: 'difference',
      render: (value, record) => <SignedQuantity value={value} unit={record.unit} />,
    },
    {
      title: 'Reason',
      dataIndex: 'reason',
      key: 'reason',
      render: (value) => getReasonLabel(value) || '—',
    },
    {
      title: 'Note',
      dataIndex: 'note',
      key: 'note',
      ellipsis: true,
      render: (value) => <span className={styles.muted}>{value || '—'}</span>,
    },
    {
      title: 'Recorded by',
      dataIndex: 'userName',
      key: 'userName',
      width: 150,
      render: (value) => (
        <Space size={8}>
          <Avatar size={24} className={styles.avatar}>
            {getInitials(value)}
          </Avatar>
          {value}
        </Space>
      ),
    },
  ];

  const handleChange = (pagination, tableFilters) => {
    const nextType = tableFilters.type?.[0];
    const nextIngredientId = tableFilters.ingredientId?.[0];
    if (nextType !== filters.type || nextIngredientId !== filters.ingredientId) {
      onFiltersChange({ type: nextType, ingredientId: nextIngredientId });
      return;
    }
    onPageChange(pagination.current, pagination.pageSize);
  };

  return (
    <Table
      rowKey="id"
      columns={columns}
      dataSource={transactions}
      loading={isLoading}
      scroll={{ x: 1100 }}
      onChange={handleChange}
      locale={{ emptyText: <Empty description="No transactions found" /> }}
      pagination={{
        current: meta.page,
        pageSize: meta.limit,
        total: meta.total,
        showSizeChanger: true,
        pageSizeOptions: PAGE_SIZE_OPTIONS,
        showTotal: (total, range) => `Showing ${range[0]}–${range[1]} of ${total} transactions`,
      }}
    />
  );
}
