import { useCallback, useMemo, useState } from 'react';
import { TRANSACTION_TYPES } from '../constants/stockTransaction';
import { StockAlertModal } from '../features/stock-alerts/components/StockAlertModal';
import { useStockAlertList } from '../features/stock-alerts/hooks/useStockAlertList';
import { StockTransactionModal } from '../features/stock-history/components/StockTransactionModal';
import { StockAlertsContext } from '../hooks/useStockAlerts';

/** Holds one alert list and one pop-up, so any page in the layout can open the same pop-up */
export function StockAlertsProvider({ children }) {
  const [isOpen, setIsOpen] = useState(false);
  const [stockInIngredientId, setStockInIngredientId] = useState(null);
  const alertList = useStockAlertList();
  const { total, retry } = alertList;

  const openStockAlerts = useCallback(() => {
    setIsOpen(true);
    retry();
  }, [retry]);

  const handleStockIn = useCallback((item) => {
    setIsOpen(false);
    setStockInIngredientId(item.ingredientId);
  }, []);

  const handleCloseStockIn = useCallback(() => {
    setStockInIngredientId(null);
  }, []);

  const value = useMemo(() => ({ total, openStockAlerts }), [total, openStockAlerts]);

  return (
    <StockAlertsContext.Provider value={value}>
      {children}
      <StockAlertModal
        open={isOpen}
        alertList={alertList}
        onClose={() => setIsOpen(false)}
        onStockIn={handleStockIn}
      />
      <StockTransactionModal
        open={Boolean(stockInIngredientId)}
        initialType={TRANSACTION_TYPES.IN}
        initialIngredientId={stockInIngredientId ?? undefined}
        onClose={handleCloseStockIn}
        onSuccess={handleCloseStockIn}
      />
    </StockAlertsContext.Provider>
  );
}
