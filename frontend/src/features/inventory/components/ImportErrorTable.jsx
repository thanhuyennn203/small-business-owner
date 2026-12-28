import { Table } from 'antd';
import styles from './ImportIngredientsModal.module.css';

const PAGE_SIZE = 10;

const COLUMNS = [
  { title: 'Row', dataIndex: 'row', width: 56 },
  { title: 'Column', dataIndex: 'column', width: 128 },
  { title: 'Message', dataIndex: 'message' },
];

export function ImportErrorTable({ errors }) {
  return (
    <Table
      className={styles.errorTable}
      size="small"
      columns={COLUMNS}
      dataSource={errors}
      rowKey={(item) => `${item.row}-${item.column}-${item.message}`}
      pagination={{ pageSize: PAGE_SIZE, hideOnSinglePage: true, showSizeChanger: false }}
    />
  );
}
