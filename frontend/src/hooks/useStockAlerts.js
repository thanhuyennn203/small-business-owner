import { createContext, useContext } from 'react';

export const StockAlertsContext = createContext(null);

/** Number of ingredients that need restocking, and a function that opens the alert pop-up */
export function useStockAlerts() {
  const context = useContext(StockAlertsContext);

  if (!context) {
    throw new Error('useStockAlerts must be used within a StockAlertsProvider');
  }

  return context;
}
