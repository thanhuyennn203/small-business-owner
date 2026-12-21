import { Avatar, Space, Table, Tooltip } from 'antd';
import { EmptyState } from '../../../components/common/EmptyState';
import { PAGE_SIZE_OPTIONS } from '../../../constants/pagination';
import {
  ALL_REASON_OPTIONS,
  getReasonLabel,
  HISTORY_SORT,
  SORT_ORDER,
  TRANSACTION_TYPES,
  TRANSACTION_TYPE_OPTIONS,
} from '../../../constants/stockTransaction';
import { formatDateTime } from '../../../utils/formatDateTime';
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

const TO_ANTD_ORDER = { [SORT_ORDER.ASC]: 'ascend', [SORT_ORDER.DESC]: 'descend' };

export function TransactionTable({
  transactions,
  meta,
  isLoading,
  ingredients,
  filters,
  hasFilters,
  onFiltersChange,
  onClearFilters,
  onPageChange,
}) {
  const sortField = filters.sort ?? HISTORY_SORT.CREATED_AT;
  const sortOrder = TO_ANTD_ORDER[filters.order ?? SORT_ORDER.DESC];
  const getSortOrder = (field) => (sortField === field ? sortOrder : null);

  const columns = [
    {
      title: 'Date & time',
      dataIndex: 'createdAt',
      key: HISTORY_SORT.CREATED_AT,
      width: 170,
      sorter: true,
      sortDirections: ['descend', 'ascend', 'descend'],
      sortOrder: getSortOrder(HISTORY_SORT.CREATED_AT),
      render: (value) => <span className={styles.muted}>{formatDateTime(value)}</span>,
    },
    {
      title: 'Ingredient',
      dataIndex: 'ingredientName',
      key: 'ingredientId',
      width: 190,
      sorter: true,
      sortOrder: getSortOrder(HISTORY_SORT.INGREDIENT_NAME),
      filters: ingredients.map((item) => ({ text: item.name, value: item.id })),
      filterSearch: true,
      filterMultiple: false,
      filteredValue: filters.ingredientId ? [filters.ingredientId] : null,
      render: (value, record) => (
        <>
          <span className={styles.strong}>{value}</span>
          {record.ingredientCode && <span className={styles.code}>{record.ingredientCode}</span>}
        </>
      ),
    },
    {
      title: 'Type',
      dataIndex: 'type',
      key: 'type',
      width: 105,
      filters: TRANSACTION_TYPE_OPTIONS.map((item) => ({ text: item.label, value: item.value })),
      filterMultiple: false,
      filteredValue: filters.type ? [filters.type] : null,
      render: (value) => <TransactionTypeTag type={value} />,
    },
    {
      title: 'Quantity',
      dataIndex: 'quantity',
      key: 'quantity',
      width: 120,
      render: (value, record) => {
        const formatted = formatQuantity(value, record.unit);
        if (record.type === TRANSACTION_TYPES.COUNT) {
          return (
            <div className={styles.quantityCell}>
              <span className={styles.strong}>{formatted}</span>
              <span className={styles.quantityCaption}>Counted</span>
            </div>
          );
        }
        return <span className={styles.strong}>{formatted}</span>;
      },
    },
    {
      title: 'Before',
      dataIndex: 'quantityBefore',
      key: 'quantityBefore',
      width: 110,
      render: (value, record) => (
        <span className={styles.muted}>{formatQuantity(value, record.unit)}</span>
      ),
    },
    {
      title: 'After',
      dataIndex: 'quantityAfter',
      key: 'quantityAfter',
      width: 110,
      render: (value, record) => formatQuantity(value, record.unit),
    },
    {
      title: 'Change',
      dataIndex: 'difference',
      key: 'difference',
      width: 120,
      render: (value, record) => <SignedQuantity value={value} unit={record.unit} />,
    },
    {
      title: 'Reason',
      dataIndex: 'reason',
      key: 'reason',
      width: 125,
      filters: ALL_REASON_OPTIONS.map((item) => ({ text: item.label, value: item.value })),
      filterMultiple: false,
      filteredValue: filters.reason ? [filters.reason] : null,
      render: (value) => getReasonLabel(value) || '—',
    },
    {
      title: 'Note',
      dataIndex: 'note',
      key: 'note',
      ellipsis: { showTitle: false },
      render: (value) =>
        value ? (
          <Tooltip placement="topLeft" title={value}>
            <span className={styles.muted}>{value}</span>
          </Tooltip>
        ) : (
          <span className={styles.muted}>—</span>
        ),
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

  const handleChange = (pagination, tableFilters, sorter, { action }) => {
    if (action === 'paginate') {
      onPageChange(pagination.current, pagination.pageSize);
      return;
    }
    const isIngredientSort = sorter.columnKey === 'ingredientId' && sorter.order;
    const isDateSort = sorter.columnKey === HISTORY_SORT.CREATED_AT && sorter.order;
    let sort;
    if (isIngredientSort) sort = HISTORY_SORT.INGREDIENT_NAME;
    else if (isDateSort) sort = HISTORY_SORT.CREATED_AT;
    onFiltersChange({
      ...filters,
      type: tableFilters.type?.[0],
      ingredientId: tableFilters.ingredientId?.[0],
      reason: tableFilters.reason?.[0],
      sort,
      order: sort && sorter.order === 'ascend' ? SORT_ORDER.ASC : undefined,
    });
  };

  return (
    <Table
      size="middle"
      rowKey="id"
      columns={columns}
      dataSource={transactions}
      loading={isLoading}
      scroll={{ x: 1260 }}
      onChange={handleChange}
      locale={{
        emptyText: (
          <EmptyState
            description={
              hasFilters
                ? 'No stock transactions match the current selection.'
                : 'No stock transactions found.'
            }
            actionText={hasFilters ? 'Clear filters' : undefined}
            onAction={hasFilters ? onClearFilters : undefined}
          />
        ),
      }}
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
