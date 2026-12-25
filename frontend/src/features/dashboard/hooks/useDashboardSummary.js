import { useCallback, useEffect, useState } from 'react';
import { getDashboardSummary } from '../../../services/dashboardService';
import { INVENTORY_CHANGED_EVENT } from '../../../services/inventoryEvents';

const EMPTY_SUMMARY = {
  kpis: {
    total_active: 0,
    category_count: 0,
    in_stock: 0,
    low_stock: 0,
    out_of_stock: 0,
    transactions_7d: 0,
    in_7d: 0,
    out_7d: 0,
  },
  restock: {
    total: 0,
    items: [],
  },
  recent_activities: [],
};

/**
 * Shared hook that loads GET /api/dashboard/summary once for all Dashboard widgets
 * (KPI cards, Alert banner, Stock status donut in SBO-72, and lists in SBO-73).
 */
export function useDashboardSummary() {
  const [summary, setSummary] = useState(EMPTY_SUMMARY);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [error, setError] = useState(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [loadedTick, setLoadedTick] = useState(-1);

  const refetch = useCallback(() => {
    setError(null);
    setRefreshTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let isCancelled = false;

    getDashboardSummary()
      .then((data) => {
        if (isCancelled) return;
        setSummary(data);
        setHasLoadedOnce(true);
        setError(null);
        setLoadedTick(refreshTick);
      })
      .catch((requestError) => {
        if (isCancelled) return;
        setError(requestError);
        setLoadedTick(refreshTick);
      });

    return () => {
      isCancelled = true;
    };
  }, [refreshTick]);

  useEffect(() => {
    window.addEventListener(INVENTORY_CHANGED_EVENT, refetch);
    return () => window.removeEventListener(INVENTORY_CHANGED_EVENT, refetch);
  }, [refetch]);

  const isLoading = loadedTick !== refreshTick;

  return {
    summary,
    kpis: summary.kpis,
    restock: summary.restock,
    recentActivities: summary.recent_activities,
    isLoading,
    hasLoadedOnce,
    error: !isLoading ? error : null,
    refetch,
  };
}
