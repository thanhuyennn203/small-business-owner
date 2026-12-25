import { useCallback, useMemo, useState } from 'react';
import { StockAlertModal } from '../features/stock-alerts/components/StockAlertModal';
import { useStockAlertList } from '../features/stock-alerts/hooks/useStockAlertList';
import { StockAlertsContext } from '../hooks/useStockAlerts';

/** Holds one alert list and one pop-up, so any page in the layout can open the same pop-up */
export function StockAlertsProvider({ children }) {
  const [isOpen, setIsOpen] = useState(false);
  const alertList = useStockAlertList();
  const { total, refresh } = alertList;

  const openStockAlerts = useCallback(() => {
    setIsOpen(true);
    refresh();
  }, [refresh]);

  const value = useMemo(() => ({ total, openStockAlerts }), [total, openStockAlerts]);

  return (
    <StockAlertsContext.Provider value={value}>
      {children}
      <StockAlertModal open={isOpen} alertList={alertList} onClose={() => setIsOpen(false)} />
    </StockAlertsContext.Provider>
  );
}
