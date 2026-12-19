import { TRANSACTION_TYPES } from '../../../constants/stockTransaction';
import styles from './StockHistory.module.css';

const TYPE_CLASS = {
  [TRANSACTION_TYPES.IN]: styles.typeIn,
  [TRANSACTION_TYPES.OUT]: styles.typeOut,
  [TRANSACTION_TYPES.COUNT]: styles.typeCount,
};

export function TransactionTypeTag({ type }) {
  return <span className={`${styles.typeTag} ${TYPE_CLASS[type] ?? ''}`}>{type}</span>;
}
