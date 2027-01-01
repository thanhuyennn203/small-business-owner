import {
  ClearOutlined,
  DeleteOutlined,
  EditOutlined,
  ReloadOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import { Button, Input, Table, Typography } from 'antd';
import { useEffect, useRef, useState } from 'react';
import { StockStatusTag } from '../../../components/common/StockStatusTag';
import { Thumbnail } from '../../../components/common/Thumbnail';
import { STOCK_STATUS_OPTIONS } from '../../../constants/stockStatus';
import { formatInventoryDate, formatQuantity } from '../../../utils/stockHelpers';
import { useDebounce } from '../../../hooks/useDebounce';
import styles from './InventoryTable.module.css';
import { TablePagination } from './TablePagination';
import { ColumnFilter } from './ColumnFilter';

export function InventoryTable({
  ingredients,
  filterIngredients,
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
  const ingredientSource = filterIngredients?.length ? filterIngredients : ingredients;
  const seenNames = new Set();
  const ingredientOptions = ingredientSource.reduce((options, ingredient) => {
    if (!ingredient?.name || seenNames.has(ingredient.name)) return options;
    seenNames.add(ingredient.name);
    options.push({
      key: `ingredient-${ingredient.id}`,
      value: ingredient.name,
      label: ingredient.name,
    });
    return options;
  }, []);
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
  const previousSearch = useRef(search);
  const submittedSearch = useRef(search);
  const debouncedQuery = useDebounce(query, 500);
  const hasFilters = Boolean(search || categoryId != null || status);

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
      title: (
        <ColumnFilter
          label="Ingredient"
          allLabel="All ingredients"
          options={ingredientOptions}
          value={search || null}
          onChange={(value) => {
            const nextSearch = value || '';
            setQuery(nextSearch);
            submittedSearch.current = nextSearch;
            onSearch(nextSearch);
          }}
        />
      ),
      dataIndex: 'name',
      key: 'name',
      render: (_, item) => (
        <div className={styles.ingredientWithThumb}>
          <Thumbnail src={item.image} />
          <Typography.Text className={styles.ingredientName} ellipsis={{ tooltip: item.name }}>
            {item.name}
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
      width: 118,
      ellipsis: true,
    },
    {
      title: 'Current stock',
      key: 'quantity',
      width: 114,
      ellipsis: true,
      render: (_, item) => (
        <span className={styles.quantity} title={`${formatQuantity(item.quantity)} ${item.unit}`}>
          {formatQuantity(item.quantity)} <span>{item.unit}</span>
        </span>
      ),
    },
    {
      title: 'Min.stock',
      key: 'minimum_stock',
      width: 96,
      ellipsis: true,
      render: (_, item) => {
        const text = `${formatQuantity(item.minimum_stock)} ${item.unit}`;
        return (
          <span className={styles.cellNoWrap} title={text}>
            {text}
          </span>
        );
      },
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
      width: 112,
      render: (_, item) => (
        <StockStatusTag quantity={item.quantity} minimumStock={item.minimum_stock} />
      ),
    },
    {
      title: 'Updated',
      dataIndex: 'updated_at',
      key: 'updated_at',
      width: 106,
      ellipsis: true,
      render: (value) => {
        const formatted = formatInventoryDate(value);
        return (
          <span className={styles.updatedDate} title={formatted}>
            {formatted}
          </span>
        );
      },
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
      width: 100,
      fixed: 'right',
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
          id="inventory-search"
          name="search"
          className={styles.listSearch}
          allowClear
          prefix={<SearchOutlined aria-hidden="true" />}
          placeholder="Search by ingredient name or code..."
          aria-label="Search ingredients by name or code"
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
      <div className={styles.activeTableShell}>
        <Table
          size="middle"
          tableLayout="fixed"
          className={styles.table}
          rowKey="id"
          columns={columns}
          dataSource={ingredients}
          loading={isLoading}
          pagination={false}
          scroll={{ x: 920 }}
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
