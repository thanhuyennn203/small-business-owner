import { PictureOutlined, UndoOutlined } from '@ant-design/icons';
import { Button, Pagination, Table, Typography } from 'antd';
import { PAGE_SIZE_OPTIONS } from '../../../constants/pagination';
import styles from './DeletedCategoryTable.module.css';

// Deleted tab: same look as the list, only a Restore action. The API sorts it A–Z.
export function DeletedCategoryTable({ categories, meta, isLoading, onPageChange, onRestore }) {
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
      render: (name) => (
        <span className={styles.name}>
          <span className={styles.thumbnail} aria-hidden="true">
            <PictureOutlined />
          </span>
          {name}
        </span>
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 160,
      render: (_, category) => (
        <Button
          className={styles.restoreButton}
          icon={<UndoOutlined />}
          aria-label={`Restore ${category.name}`}
          onClick={() => onRestore(category)}
        >
          Restore
        </Button>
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
        />
      </div>
      <div className={styles.footer}>
        <Typography.Text className={styles.footerText}>
          Showing {start}–{end} of {meta.total} deleted categories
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
