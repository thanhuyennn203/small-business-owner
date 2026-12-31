import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_LIMIT, DEFAULT_PAGE } from '../../../constants/pagination';
import { INVENTORY_CHANGED_EVENT } from '../../../services/inventoryEvents';
import { getStockTransactions } from '../../../services/stockTransactionService';

/**
 * filters: { ingredientId, type, reason, from, to, sort, order }.
 * Pagination resets to page 1 whenever a filter changes.
 * When isEnabled is false (e.g. invalid date range), no request is sent.
 */
export function useStockTransactions(filters = {}, { isEnabled = true } = {}) {
  const filtersKey = JSON.stringify(filters);
  const [transactions, setTransactions] = useState([]);
  const [meta, setMeta] = useState({
    page: DEFAULT_PAGE,
    limit: DEFAULT_LIMIT,
    total: 0,
    totalPages: 1,
  });
  const [pagination, setPagination] = useState({ page: DEFAULT_PAGE, limit: DEFAULT_LIMIT });
  const [error, setError] = useState(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [loadedKey, setLoadedKey] = useState(null);

  const [prevFiltersKey, setPrevFiltersKey] = useState(filtersKey);
  if (prevFiltersKey !== filtersKey) {
    setPrevFiltersKey(filtersKey);
    setPagination((prev) => ({ ...prev, page: DEFAULT_PAGE }));
  }

  const effectivePagination =
    prevFiltersKey !== filtersKey ? { ...pagination, page: DEFAULT_PAGE } : pagination;
  const requestKey = isEnabled
    ? JSON.stringify({ filtersKey, pagination: effectivePagination, refreshTick })
    : null;

  useEffect(() => {
    if (!requestKey) return undefined;
    let isCancelled = false;

    const { filtersKey: rawFilters, pagination: currentPagination } = JSON.parse(requestKey);

    getStockTransactions({ ...JSON.parse(rawFilters), ...currentPagination })
      .then((result) => {
        if (isCancelled) return;
        setTransactions(result.data);
        setMeta(result.meta);
        setError(null);
        setLoadedKey(requestKey);
      })
      .catch((err) => {
        if (isCancelled) return;
        setTransactions([]);
        setError(err);
        setLoadedKey(requestKey);
      });

    return () => {
      isCancelled = true;
    };
  }, [requestKey]);

  const handlePageChange = useCallback((page, limit) => {
    setPagination({ page, limit });
  }, []);

  const refetch = useCallback(() => {
    setError(null);
    setRefreshTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    window.addEventListener(INVENTORY_CHANGED_EVENT, refetch);
    return () => window.removeEventListener(INVENTORY_CHANGED_EVENT, refetch);
  }, [refetch]);

  const isLoading = Boolean(requestKey && loadedKey !== requestKey);

  return {
    transactions,
    meta,
    isLoading,
    error: isEnabled && !isLoading ? error : null,
    handlePageChange,
    refetch,
  };
}
