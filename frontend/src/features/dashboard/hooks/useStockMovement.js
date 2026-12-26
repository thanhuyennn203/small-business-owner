import { useCallback, useEffect, useRef, useState } from 'react';
import { getStockMovement } from '../../../services/dashboardService';
import { INVENTORY_CHANGED_EVENT } from '../../../services/inventoryEvents';

/**
 * Loads GET /api/dashboard/stock-movement for the Stock IN vs OUT chart.
 * Reloads when stock changes and keeps the current chart on screen while it does.
 */
export function useStockMovement() {
  const [days, setDays] = useState(null);
  const [error, setError] = useState(null);
  const latestRequestId = useRef(0);

  const load = useCallback(() => {
    const requestId = ++latestRequestId.current;

    getStockMovement()
      .then((nextDays) => {
        if (requestId !== latestRequestId.current) return;
        setDays(nextDays);
        setError(null);
      })
      .catch((requestError) => {
        if (requestId !== latestRequestId.current) return;
        setError(requestError);
      });
  }, []);

  useEffect(() => {
    load();
    window.addEventListener(INVENTORY_CHANGED_EVENT, load);
    return () => window.removeEventListener(INVENTORY_CHANGED_EVENT, load);
  }, [load]);

  /** Clears the error first, so the retry shows the loader or the last chart. */
  const refetch = useCallback(() => {
    setError(null);
    load();
  }, [load]);

  return {
    days: days ?? [],
    isLoading: days === null && error === null,
    error,
    refetch,
  };
}
