import { formatSignedQuantity } from '../../../utils/formatNumber';
import styles from './StockHistory.module.css';

/** Green "+12 kg", red "−2 kg" or muted "No change". */
export function SignedQuantity({ value, unit }) {
  const number = Number(value);
  let className = styles.muted;
  if (number > 0) className = styles.positive;
  if (number < 0) className = styles.negative;
  return <span className={className}>{formatSignedQuantity(number, unit)}</span>;
}
