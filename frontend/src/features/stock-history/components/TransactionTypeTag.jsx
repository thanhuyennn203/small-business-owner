import { ArrowDownOutlined, ArrowUpOutlined, NumberOutlined } from '@ant-design/icons';
import { TRANSACTION_TYPES } from '../../../constants/stockTransaction';
import styles from './StockHistory.module.css';

// Icon + text so the type is clear without relying on colour alone.
const TYPE_STYLE = {
  [TRANSACTION_TYPES.IN]: { className: styles.typeIn, icon: <ArrowDownOutlined /> },
  [TRANSACTION_TYPES.OUT]: { className: styles.typeOut, icon: <ArrowUpOutlined /> },
  [TRANSACTION_TYPES.COUNT]: { className: styles.typeCount, icon: <NumberOutlined /> },
};

export function TransactionTypeTag({ type }) {
  const { className = '', icon = null } = TYPE_STYLE[type] ?? {};
  return (
    <span className={`${styles.typeTag} ${className}`}>
      <span aria-hidden="true">{icon}</span>
      {type}
    </span>
  );
}
