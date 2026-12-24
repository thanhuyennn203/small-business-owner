import { Pagination } from 'antd';
import { PAGE_SIZE_OPTIONS } from '../../../constants/pagination';
import styles from './TablePagination.module.css';

export function TablePagination({ page, limit, total, onPageChange }) {
  return (
    <Pagination
      className={styles.pagination}
      current={page}
      pageSize={limit}
      total={total}
      pageSizeOptions={PAGE_SIZE_OPTIONS}
      showSizeChanger
      showLessItems
      onChange={onPageChange}
    />
  );
}
