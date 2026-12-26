import { Tag } from 'antd';
import { STOCK_STATUS } from '../../constants/stockStatus';
import { getStockStatus } from '../../utils/stockHelpers';
import styles from './StockStatusTag.module.css';

const STATUS_CLASS_NAMES = {
  [STOCK_STATUS.OUT_OF_STOCK]: styles.outOfStock,
  [STOCK_STATUS.LOW_STOCK]: styles.lowStock,
  [STOCK_STATUS.IN_STOCK]: styles.inStock,
};

export function StockStatusTag({ quantity, minimumStock }) {
  const { key, label } = getStockStatus(quantity, minimumStock);
  return <Tag className={`${styles.tag} ${STATUS_CLASS_NAMES[key]}`}>{label}</Tag>;
}
