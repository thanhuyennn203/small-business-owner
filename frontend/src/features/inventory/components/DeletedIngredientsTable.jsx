import { ClearOutlined, SearchOutlined } from '@ant-design/icons';
import { Button, Input, Table, Typography } from 'antd';
import { useEffect, useRef, useState } from 'react';
import { formatQuantity } from '../../../utils/stockHelpers';
import { useDebounce } from '../../../hooks/useDebounce';
import { Thumbnail } from '../../../components/common/Thumbnail';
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
  search,
  isLoading,
  onPageChange,
  onSearch,
  onClearFilters,
  onRestore,
  actionIngredientId,
}) {
  const [query, setQuery] = useState(search);
  const previousSearch = useRef(search);
  const submittedSearch = useRef(search);
  const debouncedQuery = useDebounce(query, 500);
  const hasFilters = Boolean(search);

  useEffect(() => {
    if (search !== previousSearch.current) {
      previousSearch.current = search;
      if (search !== submittedSearch.current) setQuery(search);
      return;
    }

    const nextSearch = debouncedQuery.trim();
    if (query.trim() !== nextSearch) return;
    if (nextSearch !== search) {
      submittedSearch.current = nextSearch;
      onSearch(nextSearch);
    }
  }, [debouncedQuery, query, search, onSearch]);

  const columns = [
    {
      title: 'Code',
      dataIndex: 'code',
      key: 'code',
      width: 128,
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
      render: (_, ingredient) => (
        <div className={styles.ingredientWithThumb}>
          <Thumbnail src={ingredient.image} />
          <Typography.Text
            className={styles.deletedIngredientName}
            ellipsis={{ tooltip: ingredient.name }}
          >
            {ingredient.name}
          </Typography.Text>
        </div>
      ),
    },
    {
      title: 'Category',
      dataIndex: 'category_name',
      key: 'category_name',
      width: 118,
      ellipsis: true,
    },
    {
      title: 'Last quantity',
      key: 'deleted_quantity',
      width: 114,
      ellipsis: true,
      render: (_, ingredient) => {
        const quantity =
          ingredient.deleted_quantity ?? ingredient.last_quantity ?? ingredient.quantity;
        const hasQuantity = quantity !== undefined && quantity !== null;
        const title = hasQuantity ? `${formatQuantity(quantity)} ${ingredient.unit}` : '—';
        return (
          <span className={styles.quantity} title={title}>
            {hasQuantity ? formatQuantity(quantity) : '—'}{' '}
            {hasQuantity ? <span>{ingredient.unit}</span> : null}
          </span>
        );
      },
    },
    {
      title: 'Deleted on',
      key: 'deleted_at',
      width: 112,
      ellipsis: true,
      render: (_, ingredient) => {
        const formatted = formatDeletedDate(ingredient.deleted_at || ingredient.updated_at);
        return (
          <span className={styles.updatedDate} title={formatted}>
            {formatted}
          </span>
        );
      },
    },
    {
      title: 'Deleted by',
      key: 'deleted_by_name',
      width: 136,
      ellipsis: true,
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
      width: 100,
      fixed: 'right',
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
    <section className={styles.tableRegion}>
      <div className={styles.searchToolbar}>
        <Input
          className={styles.listSearch}
          allowClear
          prefix={<SearchOutlined aria-hidden="true" />}
          placeholder="Search by ingredient name or code..."
          aria-label="Search deleted ingredients"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        {hasFilters && (
          <Button
            icon={<ClearOutlined />}
            onClick={() => {
              setQuery('');
              submittedSearch.current = '';
              onClearFilters();
            }}
          >
            Clear filters
          </Button>
        )}
      </div>
      <div className={styles.deletedTableShell}>
        <Table
          size="middle"
          tableLayout="fixed"
          className={`${styles.table} ${styles.deletedTable}`}
          rowKey="id"
          columns={columns}
          dataSource={ingredients}
          loading={isLoading}
          pagination={false}
          scroll={{ x: 880 }}
          rowClassName={() => styles.deletedRow}
          locale={{
            emptyText: (
              <Typography.Text style={{ color: 'var(--color-text-secondary)' }}>
                No deleted ingredients found.
              </Typography.Text>
            ),
          }}
        />
      </div>
      <div className={styles.paginationRow}>
        <Typography.Text style={{ color: 'var(--color-text-secondary)' }}>
          Showing {start}–{end} of {meta.total} deleted ingredients
        </Typography.Text>
        <TablePagination page={page} limit={limit} total={meta.total} onPageChange={onPageChange} />
      </div>
    </section>
  );
}
