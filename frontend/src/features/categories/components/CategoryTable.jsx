import {
  DeleteOutlined,
  EditOutlined,
  EyeOutlined,
  PictureOutlined,
  RightOutlined,
} from '@ant-design/icons';
import { Button, Empty, Pagination, Table, Tag, Typography } from 'antd';
import { useState } from 'react';
import { PAGE_SIZE_OPTIONS } from '../../../constants/pagination';
import { formatDate } from '../../../utils/formatDate';
import { CategoryIngredientsPreview } from './CategoryIngredientsPreview';
import { getImageUrl } from '../../../utils/imageUrl';
import styles from './CategoryTable.module.css';

export function CategoryTable({
  categories,
  meta,
  isLoading,
  onPageChange,
  onView,
  onEdit,
  onDelete,
  highlightId,
}) {
  // Only one category is open at a time
  const [openId, setOpenId] = useState(null);

  const toggle = (id) => setOpenId((current) => (current === id ? null : id));

  const columns = [
    {
      title: 'Code',
      dataIndex: 'code',
      key: 'code',
      width: 110,
      render: (code) => <span className={styles.code}>{code}</span>,
    },
    {
      title: 'Category name',
      dataIndex: 'name',
      key: 'name',
      render: (name, category) => {
        const isOpen = openId === category.id;
        return (
          <button
            type="button"
            className={styles.nameButton}
            aria-expanded={isOpen}
            onClick={() => toggle(category.id)}
          >
            <RightOutlined rotate={isOpen ? 90 : 0} className={styles.arrow} />
            <span className={styles.thumbnail} aria-hidden="true">
              {category.image ? (
                <img src={getImageUrl(category.image)} alt="" />
              ) : (
                <PictureOutlined />
              )}
            </span>
            {name}
          </button>
        );
      },
    },
    {
      title: 'Ingredients in use',
      dataIndex: 'ingredient_count',
      key: 'ingredient_count',
      render: (count) => <Tag className={styles.countPill}>{count ?? 0} items</Tag>,
    },
    {
      title: 'Created',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (createdAt) => <span className={styles.created}>{formatDate(createdAt)}</span>,
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, category) => (
        <div className={styles.actions}>
          <Button
            className={styles.actionButton}
            icon={<EyeOutlined />}
            title="View details"
            aria-label={`View ${category.name}`}
            onClick={() => onView(category)}
          />
          <Button
            className={styles.actionButton}
            icon={<EditOutlined />}
            title={`Edit ${category.name}`}
            aria-label={`Edit ${category.name}`}
            onClick={() => onEdit(category)}
          />
          <Button
            className={`${styles.actionButton} ${styles.deleteButton}`}
            icon={<DeleteOutlined />}
            title={`Delete ${category.name}`}
            aria-label={`Delete ${category.name}`}
            onClick={() => onDelete(category)}
          />
        </div>
      ),
    },
  ];

  const start = meta.total === 0 ? 0 : (meta.page - 1) * meta.limit + 1;
  const end = Math.min(meta.page * meta.limit, meta.total);

  return (
    <>
      <div className={styles.tableShell}>
        <Table
          className={styles.table}
          rowKey="id"
          columns={columns}
          dataSource={categories}
          loading={isLoading}
          pagination={false}
          rowClassName={(category) => (category.id === highlightId ? styles.highlight : '')}
          expandable={{
            expandedRowKeys: openId ? [openId] : [],
            showExpandColumn: false,
            expandedRowRender: (category) => (
              <CategoryIngredientsPreview category={category} onViewAll={() => onView(category)} />
            ),
          }}
          locale={{
            emptyText: <Empty description="No categories found" />,
          }}
        />
      </div>
      <div className={styles.footer}>
        <Typography.Text className={styles.footerText}>
          Showing {start}–{end} of {meta.total} categories
        </Typography.Text>
        <Pagination
          current={meta.page}
          pageSize={meta.limit}
          total={meta.total}
          showSizeChanger
          pageSizeOptions={PAGE_SIZE_OPTIONS}
          onChange={onPageChange}
        />
      </div>
    </>
  );
}
