import { DeleteOutlined } from '@ant-design/icons';
import { Button, Pagination, Table, Tag, Typography } from 'antd';
import { useState } from 'react';
import { Thumbnail } from '../../../components/common/Thumbnail';
import { PAGE_SIZE_OPTIONS } from '../../../constants/pagination';
import { STOCK_STATUS } from '../../../constants/stockStatus';
import { formatQuantity, getStockStatus } from '../../../utils/stockHelpers';
import styles from './CategoryIngredientsTable.module.css';

const DEFAULT_INGREDIENT_PAGE_SIZE = 10;

const STATUS_TAG_CLASSES = {
  [STOCK_STATUS.OUT_OF_STOCK]: styles.statusOutOfStock,
  [STOCK_STATUS.LOW_STOCK]: styles.statusLowStock,
  [STOCK_STATUS.IN_STOCK]: styles.statusInStock,
};
// With onDelete: the detail page table (actions, paging). Without: the read-only preview in the list
export function CategoryIngredientsTable({ ingredients, onDelete }) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_INGREDIENT_PAGE_SIZE);
  const isPreview = !onDelete;

  const handlePageChange = (nextPage, nextPageSize) => {
    if (nextPageSize !== pageSize) {
      setPageSize(nextPageSize);
      setPage(1);
      return;
    }
    setPage(nextPage);
  };
  const columns = [
    {
      title: 'Code',
      dataIndex: 'code',
      key: 'code',
      width: 150,
      ellipsis: true,
      render: (code) => (
        <span className={styles.code} title={code}>
          {code}
        </span>
      ),
    },
    {
      title: 'Ingredient',
      dataIndex: 'name',
      key: 'name',
      ellipsis: true,
      render: (name, item) => (
        <span className={styles.nameWithThumb}>
          <Thumbnail src={item.image} size={28} />
          <span className={styles.name} title={name}>
            {name}
          </span>
        </span>
      ),
    },
    {
      title: 'Quantity',
      key: 'quantity',
      width: 130,
      ellipsis: true,
      render: (_, item) => (
        <span className={styles.quantity} title={`${formatQuantity(item.quantity)} ${item.unit}`}>
          {formatQuantity(item.quantity)} <span>{item.unit}</span>
        </span>
      ),
    },
    {
      title: 'Min. stock',
      key: 'minimum_stock',
      width: 130,
      ellipsis: true,
      render: (_, item) => {
        const text = `${formatQuantity(item.minimum_stock)} ${item.unit}`;
        return (
          <span className={styles.secondary} title={text}>
            {text}
          </span>
        );
      },
    },
    {
      title: 'Status',
      key: 'status',
      width: 130,
      render: (_, item) => {
        const stockStatus = getStockStatus(item.quantity, item.minimum_stock);
        return (
          <Tag className={`${styles.statusTag} ${STATUS_TAG_CLASSES[stockStatus.key]}`}>
            {stockStatus.label}
          </Tag>
        );
      },
    },
  ];

  // Only the detail page table can delete ingredients
  if (!isPreview) {
    columns.push({
      title: 'Actions',
      key: 'actions',
      width: 96,
      render: (_, item) => (
        <Button
          className={styles.deleteButton}
          icon={<DeleteOutlined />}
          title={`Delete ${item.name}`}
          aria-label={`Delete ${item.name}`}
          onClick={() => onDelete(item)}
        />
      ),
    });
  }

  // The API returns every ingredient at once, so the page is cut here.
  // After a delete the list can shrink, so the page never goes past the last one.
  const total = ingredients.length;
  const lastPage = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(page, lastPage);
  const startIndex = (current - 1) * pageSize;
  const pageItems = ingredients.slice(startIndex, startIndex + pageSize);
  const start = total === 0 ? 0 : startIndex + 1;
  const end = startIndex + pageItems.length;

  const table = (
    <Table
      tableLayout="fixed"
      className={isPreview ? `${styles.table} ${styles.compact}` : styles.table}
      rowKey="id"
      columns={columns}
      dataSource={isPreview ? ingredients : pageItems}
      pagination={false}
      scroll={{ x: isPreview ? 660 : 760 }}
      locale={{
        emptyText: (
          <Typography.Text className={styles.empty}>
            No ingredients in this category yet.
          </Typography.Text>
        ),
      }}
    />
  );

  if (isPreview) {
    return table;
  }

  return (
    <>
      <div className={styles.tableShell}>{table}</div>
      <div className={styles.footer}>
        <Typography.Text className={styles.footerText}>
          Showing {start}–{end} of {total} ingredients
        </Typography.Text>
        <Pagination
          current={current}
          pageSize={pageSize}
          total={total}
          showSizeChanger
          pageSizeOptions={PAGE_SIZE_OPTIONS}
          onChange={handlePageChange}
        />
      </div>
    </>
  );
}
