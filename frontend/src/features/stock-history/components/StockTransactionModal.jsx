import { Modal } from 'antd';
import { StockTransactionForm } from './StockTransactionForm';

/**
 * "Update stock" modal. Shared: Inventory can open it too, e.g.
 * <StockTransactionModal open initialType="OUT" initialIngredientId={id} ... />
 * The form unmounts on close, so every open starts clean with fresh quantities.
 */
export function StockTransactionModal({
  open,
  onClose,
  onSuccess,
  initialType,
  initialIngredientId,
}) {
  return (
    <Modal
      open={open}
      title="Update stock"
      width="min(1100px, calc(100vw - 2rem))"
      centered
      footer={null}
      mask={{ closable: false }}
      destroyOnHidden
      onCancel={onClose}
    >
      <StockTransactionForm
        initialType={initialType}
        initialIngredientId={initialIngredientId}
        onCancel={onClose}
        onSuccess={onSuccess}
      />
    </Modal>
  );
}
