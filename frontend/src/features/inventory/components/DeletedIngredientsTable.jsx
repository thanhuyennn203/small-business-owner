import { SearchOutlined } from '@ant-design/icons';
import { Button, Input, Table, Typography } from 'antd';
import { formatQuantity } from '../../../utils/stockHelpers';
import styles from './InventoryTable.module.css';
import { TablePagination } from './TablePagination';

function formatDeletedDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function DeletedIngredientsTable({
  ingredients,
  meta,
  page,
  limit,
  isLoading,
  onPageChange,
  onRestore,
  actionIngredientId,
}) {
  const columns = [
    {
      title: 'Ingredient',
      dataIndex: 'name',
      key: 'name',
      render: (_, ingredient) => (
        <Typography.Text className={styles.deletedIngredientName}>
          {ingredient.name}
        </Typography.Text>
      ),
    },
    {
      title: 'Category',
      dataIndex: 'category_name',
      key: 'category_name',
    },
    {
      title: 'Stock',
      key: 'deleted_quantity',
      render: (_, ingredient) => {
        const quantity =
          ingredient.deleted_quantity ?? ingredient.last_quantity ?? ingredient.quantity;
        return (
          <span className={styles.quantity}>
            {quantity === undefined || quantity === null ? '—' : formatQuantity(quantity)}{' '}
            {quantity === undefined || quantity === null ? null : <span>{ingredient.unit}</span>}
          </span>
        );
      },
    },
    {
      title: 'Deleted on',
      key: 'deleted_at',
      render: (_, ingredient) => formatDeletedDate(ingredient.deleted_at || ingredient.updated_at),
    },
    {
      title: 'Deleted by',
      key: 'deleted_by_name',
      render: (_, ingredient) => {
        const deletedBy = ingredient.deleted_by;
        return (
          ingredient.deleted_by_name ||
          (typeof deletedBy === 'string' ? deletedBy : deletedBy?.name) ||
          '—'
        );
      },
    },
    {
      title: 'Actions',
      key: 'actions',
      align: 'left',
      render: (_, ingredient) => (
        <div className={styles.rowActions}>
          <Button
            className={styles.restoreButton}
            type="default"
            loading={actionIngredientId === ingredient.id}
            onClick={() => onRestore(ingredient)}
          >
            Restore
          </Button>
        </div>
      ),
    },
  ];

  const start = meta.total === 0 ? 0 : (page - 1) * limit + 1;
  const end = Math.min(page * limit, meta.total);

  return (
    <section className={styles.deletedTableRegion}>
      <Input
        className={styles.listSearch}
        disabled
        allowClear
        prefix={<SearchOutlined aria-hidden="true" />}
        placeholder="Search by ingredient name..."
        aria-label="Search deleted ingredients"
      />
      <div className={styles.deletedTableShell}>
        <Table
          size="middle"
          className={`${styles.table} ${styles.deletedTable}`}
          rowKey="id"
          columns={columns}
          dataSource={ingredients}
          loading={isLoading}
          pagination={false}
          scroll={{ x: 760 }}
          rowClassName={() => styles.deletedRow}
          locale={{
            emptyText: (
              <Typography.Text type="secondary">No deleted ingredients found.</Typography.Text>
            ),
          }}
        />
      </div>
      <div className={styles.paginationRow}>
        <Typography.Text type="secondary">
          Showing {start}–{end} of {meta.total} deleted ingredients
        </Typography.Text>
        <TablePagination page={page} limit={limit} total={meta.total} onPageChange={onPageChange} />
      </div>
    </section>
  );
}
