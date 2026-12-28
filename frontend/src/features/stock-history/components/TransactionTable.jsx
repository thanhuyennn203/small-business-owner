import { ReloadOutlined } from '@ant-design/icons';
import { Avatar, Button, Modal, Space, Table, Tooltip } from 'antd';
import { useState } from 'react';
import { EmptyState } from '../../../components/common/EmptyState';
import { PAGE_SIZE_OPTIONS } from '../../../constants/pagination';
import {
  getHistoryReasonOptions,
  getReasonLabel,
  HISTORY_SORT,
  isReasonValidForType,
  TRANSACTION_TYPE_OPTIONS,
  TRANSACTION_TYPES,
} from '../../../constants/stockTransaction';
import { formatDateTime } from '../../../utils/formatDateTime';
import { formatQuantity } from '../../../utils/formatNumber';
import { getImageUrl } from '../../../utils/imageUrl';
import {
  HistoryDateFilter,
  HistoryIngredientFilter,
  HistoryOptionFilter,
} from './HistoryColumnFilters';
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
  selectedIngredient,
  isLoadingIngredient,
  filters,
  hasFilters,
  dateRangeError,
  onFiltersChange,
  onClearFilters,
  onRefresh,
  onPageChange,
}) {
  const reasonOptions = getHistoryReasonOptions(filters.type);
  const [viewing, setViewing] = useState(null); // the transaction whose photo is open

  const handleSortChange = (nextSort, nextOrder) => {
    onFiltersChange({
      ...filters,
      sort: nextSort,
      order: nextOrder,
    });
  };

  const handleDateChange = (nextFrom, nextTo) => {
    onFiltersChange({
      ...filters,
      from: nextFrom,
      to: nextTo,
    });
  };

  const handleIngredientChange = (nextIngredientId) => {
    onFiltersChange({
      ...filters,
      ingredientId: nextIngredientId,
    });
  };

  const handleTypeChange = (nextType) => {
    const nextReason = isReasonValidForType(nextType, filters.reason) ? filters.reason : undefined;
    onFiltersChange({
      ...filters,
      type: nextType,
      reason: nextReason,
    });
  };

  const handleReasonChange = (nextReason) => {
    onFiltersChange({
      ...filters,
      reason: nextReason,
    });
  };

  const columns = [
    {
      title: (
        <HistoryDateFilter
          from={filters.from}
          to={filters.to}
          sort={filters.sort}
          order={filters.order}
          dateRangeError={dateRangeError}
          onDateChange={handleDateChange}
          onSortChange={handleSortChange}
        />
      ),
      dataIndex: 'createdAt',
      key: HISTORY_SORT.CREATED_AT,
      width: 170,
      render: (value) => <span className={styles.muted}>{formatDateTime(value)}</span>,
    },
    {
      title: (
        <HistoryIngredientFilter
          ingredients={ingredients}
          selectedIngredient={selectedIngredient}
          isLoadingIngredient={isLoadingIngredient}
          ingredientId={filters.ingredientId}
          sort={filters.sort}
          order={filters.order}
          onIngredientChange={handleIngredientChange}
          onSortChange={handleSortChange}
        />
      ),
      dataIndex: 'ingredientName',
      key: HISTORY_SORT.INGREDIENT_NAME,
      width: 195,
      render: (value, record) => (
        <>
          <span className={styles.strong}>{value}</span>
          {record.ingredientCode && <span className={styles.code}>{record.ingredientCode}</span>}
        </>
      ),
    },
    {
      title: (
        <HistoryOptionFilter
          label="Type"
          allLabel="All types"
          options={TRANSACTION_TYPE_OPTIONS}
          value={filters.type}
          onChange={handleTypeChange}
        />
      ),
      dataIndex: 'type',
      key: 'type',
      width: 110,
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
      title: (
        <HistoryOptionFilter
          label="Reason"
          allLabel="All reasons"
          options={reasonOptions}
          value={filters.reason}
          onChange={handleReasonChange}
        />
      ),
      dataIndex: 'reason',
      key: 'reason',
      width: 135,
      render: (value) => getReasonLabel(value) || '—',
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
      title: (
        <div className={styles.recordedByHeader}>
          <span>Recorded by</span>
          <Button
            type="text"
            size="small"
            icon={<ReloadOutlined />}
            loading={isLoading}
            disabled={Boolean(dateRangeError)}
            onClick={onRefresh}
            className={styles.reloadButton}
            aria-label="Reload stock history"
            title="Reload stock history"
          />
        </div>
      ),
      dataIndex: 'userName',
      key: 'userName',
      width: 165,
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

  const handleChange = (pagination, _tableFilters, _sorter, { action }) => {
    if (action === 'paginate') {
      onPageChange(pagination.current, pagination.pageSize);
    }
  };

  const emptyDescription = dateRangeError
    ? 'Fix the date range to see stock history.'
    : hasFilters
      ? 'No stock transactions match your filters.'
      : 'No stock transactions found.';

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
        dataSource={dateRangeError ? [] : transactions}
        loading={isLoading}
        scroll={{ x: 1370 }}
        onChange={handleChange}
        locale={{
          emptyText: (
            <EmptyState
              description={emptyDescription}
              actionText={hasFilters || dateRangeError ? 'Clear filters' : undefined}
              onAction={hasFilters || dateRangeError ? onClearFilters : undefined}
            />
          ),
        }}
        pagination={
          dateRangeError
            ? false
            : {
                current: meta.page,
                pageSize: meta.limit,
                total: meta.total,
                showSizeChanger: true,
                pageSizeOptions: PAGE_SIZE_OPTIONS,
                showTotal: (total, range) =>
                  `Showing ${range[0]}–${range[1]} of ${total} transactions`,
              }
        }
      />

      {/* A saved stock record is view-only: the photo opens large, with no way to change it */}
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