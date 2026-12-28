import { Avatar, Modal, Space, Table, Tooltip } from 'antd';
import { useState } from 'react';
import { EmptyState } from '../../../components/common/EmptyState';
import { PAGE_SIZE_OPTIONS } from '../../../constants/pagination';
import {
  getReasonLabel,
  HISTORY_SORT,
  SORT_ORDER,
  TRANSACTION_TYPES,
} from '../../../constants/stockTransaction';
import { formatDateTime } from '../../../utils/formatDateTime';
import { formatQuantity } from '../../../utils/formatNumber';
import { getImageUrl } from '../../../utils/imageUrl';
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
  filters,
  hasFilters,
  onFiltersChange,
  onClearFilters,
  onPageChange,
}) {
  const sortField = filters.sort ?? HISTORY_SORT.CREATED_AT;
  const sortOrder = TO_ANTD_ORDER[filters.order ?? SORT_ORDER.DESC] ?? 'descend';
  const getSortOrder = (field) => (sortField === field ? sortOrder : null);
  const [viewing, setViewing] = useState(null); // the transaction whose photo is open

  const columns = [
    {
      title: 'Date & time',
      dataIndex: 'createdAt',
      key: HISTORY_SORT.CREATED_AT,
      width: 170,
      sorter: true,
      sortDirections: ['descend', 'ascend'],
      sortOrder: getSortOrder(HISTORY_SORT.CREATED_AT),
      render: (value) => <span className={styles.muted}>{formatDateTime(value)}</span>,
    },
    {
      title: 'Ingredient',
      dataIndex: 'ingredientName',
      key: HISTORY_SORT.INGREDIENT_NAME,
      width: 190,
      sorter: true,
      sortDirections: ['ascend', 'descend'],
      sortOrder: getSortOrder(HISTORY_SORT.INGREDIENT_NAME),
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
      title: 'Photo',
      key: 'image',
      width: 80,
      render: (_, record) =>
        record.image ? (
          <button
            type="button"
            className={styles.thumbButton}
            aria-label={`View photo: ${record.ingredientName}, ${formatDateTime(record.createdAt)}`}
            onClick={() => setViewing(record)}
          >
            <img src={getImageUrl(record.image)} alt="" />
          </button>
        ) : null,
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

  const handleChange = (pagination, _tableFilters, sorter, { action }) => {
    if (action === 'paginate') {
      onPageChange(pagination.current, pagination.pageSize);
      return;
    }

    if (action !== 'sort') return;

    const activeSorter = Array.isArray(sorter) ? sorter[0] : sorter;
    const isIngredientSort =
      activeSorter?.columnKey === HISTORY_SORT.INGREDIENT_NAME && activeSorter?.order;
    const isDateSort = activeSorter?.columnKey === HISTORY_SORT.CREATED_AT && activeSorter?.order;

    if (isIngredientSort) {
      onFiltersChange({
        ...filters,
        sort: HISTORY_SORT.INGREDIENT_NAME,
        order: activeSorter.order === 'ascend' ? SORT_ORDER.ASC : SORT_ORDER.DESC,
      });
      return;
    }

    if (isDateSort && activeSorter.order === 'ascend') {
      onFiltersChange({
        ...filters,
        sort: HISTORY_SORT.CREATED_AT,
        order: SORT_ORDER.ASC,
      });
      return;
    }

    // Default sort (created_at DESC): keep URL clean.
    onFiltersChange({
      ...filters,
      sort: undefined,
      order: undefined,
    });
  };

  const viewingMeta = viewing
    ? [
        `${viewing.type} ${formatQuantity(viewing.quantity, viewing.unit)}`,
        formatDateTime(viewing.createdAt),
        getReasonLabel(viewing.reason),
        viewing.note,
      ]
        .filter(Boolean)
        .join(' · ')
    : '';

  return (
    <>
      <Table
        size="middle"
        rowKey="id"
        columns={columns}
        dataSource={transactions}
        loading={isLoading}
        scroll={{ x: 1340 }}
        onChange={handleChange}
        locale={{
          emptyText: (
            <EmptyState
              description={
                hasFilters
                  ? 'No stock transactions match your filters.'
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
      <Modal
        open={Boolean(viewing)}
        onCancel={() => setViewing(null)}
        footer={null}
        centered
        width="min(880px, calc(100vw - 2rem))"
        rootClassName={styles.photoViewer}
        title={
          viewing && (
            <div className={styles.viewerTitle}>
              <span className={styles.viewerName}>{viewing.ingredientName}</span>
              <span className={styles.viewerMeta}>{viewingMeta}</span>
            </div>
          )
        }
      >
        {viewing && (
          <img
            className={styles.viewerImage}
            src={getImageUrl(viewing.image)}
            alt={`Evidence photo for ${viewing.ingredientName}`}
          />
        )}
      </Modal>
    </>
  );
}
