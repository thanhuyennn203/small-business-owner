import {
  ClearOutlined,
  DeleteOutlined,
  EditOutlined,
  ReloadOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import { Button, Input, Table, Tag, Typography } from 'antd';
import { useEffect, useState } from 'react';
import { STOCK_STATUS, STOCK_STATUS_OPTIONS } from '../../../constants/stockStatus';
import { formatInventoryDate, formatQuantity, getStockStatus } from '../../../utils/stockHelpers';
import { useDebounce } from '../../../hooks/useDebounce';
import styles from './InventoryTable.module.css';
import { TablePagination } from './TablePagination';
import { ColumnFilter } from './ColumnFilter';

const statusClassNames = {
  [STOCK_STATUS.OUT_OF_STOCK]: styles.statusOutOfStock,
  [STOCK_STATUS.LOW_STOCK]: styles.statusLowStock,
  [STOCK_STATUS.IN_STOCK]: styles.statusInStock,
};

export function InventoryTable({
  ingredients,
  meta,
  page,
  limit,
  search,
  categoryId,
  status,
  isLoading,
  onPageChange,
  onSearch,
  onCategoryChange,
  onStatusChange,
  onClearFilters,
  onRefresh,
  categories,
  onEdit,
  onDelete,
  actionIngredientId,
}) {
  const ingredientOptions = ingredients.map((ingredient) => ({
    key: `ingredient-${ingredient.id}`,
    value: ingredient.name,
    label: ingredient.name,
  }));
  const categoryOptions = categories.map((category) => ({
    key: `category-${category.id}`,
    value: category.id,
    label: category.name,
  }));
  const statusOptions = STOCK_STATUS_OPTIONS.map((option) => ({
    key: `status-${option.value}`,
    value: option.value,
    label: option.label,
  }));

  const [query, setQuery] = useState(search);
  const debouncedQuery = useDebounce(query, 300);
  const hasFilters = Boolean(search || categoryId != null || status);

  useEffect(() => {
    const nextSearch = debouncedQuery.trim();
    if (query.trim() !== nextSearch) return;
    if (nextSearch !== search) onSearch(nextSearch);
  }, [debouncedQuery, query, search, onSearch]);

  const columns = [
    {
      title: (
        <ColumnFilter
          label="Ingredient"
          allLabel="All ingredients"
          options={ingredientOptions}
          value={search || null}
          onChange={(value) => {
            const nextSearch = value || '';
            setQuery(nextSearch);
            onSearch(nextSearch);
          }}
        />
      ),
      dataIndex: 'name',
      key: 'name',
      render: (_, item) => (
        <div className={styles.ingredientCell}>
          <Typography.Text className={styles.ingredientName}>{item.name}</Typography.Text>
          <Typography.Text style={{ color: 'var(--color-text-secondary)' }}>
            {item.code}
          </Typography.Text>
        </div>
      ),
    },
    {
      title: (
        <ColumnFilter
          label="Category"
          allLabel="All categories"
          options={categoryOptions}
          value={categoryId}
          onChange={onCategoryChange}
        />
      ),
      dataIndex: 'category_name',
      key: 'category',
    },
    {
      title: 'Current stock',
      key: 'quantity',
      render: (_, item) => (
        <span className={styles.quantity}>
          {formatQuantity(item.quantity)} <span>{item.unit}</span>
        </span>
      ),
    },
    {
      title: 'Min.stock',
      key: 'minimum_stock',
      render: (_, item) => `${formatQuantity(item.minimum_stock)} ${item.unit}`,
    },
    {
      title: (
        <ColumnFilter
          label="Status"
          allLabel="All stock levels"
          options={statusOptions}
          value={status}
          onChange={onStatusChange}
        />
      ),
      key: 'status',
      render: (_, item) => {
        const stockStatus = getStockStatus(item.quantity, item.minimum_stock);
        return (
          <Tag className={`${styles.statusTag} ${statusClassNames[stockStatus.key]}`}>
            {stockStatus.label}
          </Tag>
        );
      },
    },
    {
      title: 'Updated',
      dataIndex: 'updated_at',
      key: 'updated_at',
      render: formatInventoryDate,
    },
    {
      title: (
        <div className={styles.actionsHeader}>
          <span>Actions</span>
          <Button
            aria-label="Reload inventory"
            title="Reload inventory"
            icon={<ReloadOutlined />}
            type="text"
            loading={isLoading}
            onClick={onRefresh}
            className={styles.reloadButton}
          />
        </div>
      ),
      key: 'actions',
      align: 'left',
      render: (_, item) => (
        <div className={styles.rowActions}>
          <Button
            type="default"
            className={styles.editButton}
            aria-label={`Edit ${item.name}`}
            title={`Edit ${item.name}`}
            icon={<EditOutlined />}
            disabled={actionIngredientId === item.id}
            onClick={() => onEdit(item)}
          />
          <Button
            type="default"
            danger
            className={styles.deleteButton}
            aria-label={`Delete ${item.name}`}
            title={`Delete ${item.name}`}
            icon={<DeleteOutlined />}
            loading={actionIngredientId === item.id}
            onClick={() => onDelete(item)}
          />
        </div>
      ),
    },
  ];

  const start = meta.total === 0 ? 0 : (page - 1) * limit + 1;
  const end = Math.min(page * limit, meta.total);

  return (
    <div className={styles.tableRegion}>
      <div className={styles.searchToolbar}>
        <Input
          className={styles.listSearch}
          allowClear
          prefix={<SearchOutlined aria-hidden="true" />}
          placeholder="Search by ingredient name..."
          aria-label="Search ingredients by name"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        {hasFilters && (
          <Button
            icon={<ClearOutlined />}
            onClick={() => {
              setQuery('');
              onClearFilters();
            }}
          >
            Clear filters
          </Button>
        )}
      </div>
      <div className={styles.activeTableShell}>
        <Table
          size="middle"
          className={styles.table}
          rowKey="id"
          columns={columns}
          dataSource={ingredients}
          loading={isLoading}
          pagination={false}
          scroll={{ x: 900 }}
          locale={{
            emptyText: (
              <Typography.Text style={{ color: 'var(--color-text-secondary)' }}>
                {search ? `No ingredients match "${search}".` : 'No ingredients found.'}
              </Typography.Text>
            ),
          }}
        />
      </div>
      <div className={styles.paginationRow}>
        <Typography.Text style={{ color: 'var(--color-text-secondary)' }}>
          Showing {start}–{end} of {meta.total} ingredients
        </Typography.Text>
        <TablePagination page={page} limit={limit} total={meta.total} onPageChange={onPageChange} />
      </div>
    </div>
  );
}
