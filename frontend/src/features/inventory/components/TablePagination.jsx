import { Button, Space, Typography } from 'antd';
import { PAGE_SIZE_OPTIONS } from '../../../constants/pagination';
import styles from './TablePagination.module.css';

export function TablePagination({ page, limit, total, onPageChange }) {
  return (
    <Space size="small" className={styles.pageControls}>
      <Button
        aria-label="Previous page"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        ‹
      </Button>
      <Typography.Text className={styles.pageNumber}>{page}</Typography.Text>
      <Button
        aria-label="Next page"
        disabled={page * limit >= total}
        onClick={() => onPageChange(page + 1)}
      >
        ›
      </Button>
      <select
        className={styles.pageSize}
        aria-label="Ingredients per page"
        value={limit}
        onChange={(event) => onPageChange(1, Number(event.target.value))}
      >
        {PAGE_SIZE_OPTIONS.map((option) => (
          <option key={option} value={option}>
            {option} / page
          </option>
        ))}
      </select>
    </Space>
  );
}
