import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_LIMIT, DEFAULT_PAGE } from '../../../constants/pagination';
import { getStockTransactions } from '../../../services/stockTransactionService';

export function useStockTransactions({ type, ingredientId } = {}) {
  const [transactions, setTransactions] = useState([]);
  const [meta, setMeta] = useState({
    page: DEFAULT_PAGE,
    limit: DEFAULT_LIMIT,
    total: 0,
    totalPages: 1,
  });
  const [pagination, setPagination] = useState({ page: DEFAULT_PAGE, limit: DEFAULT_LIMIT });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshTick, setRefreshTick] = useState(0);

  // Back to page 1 whenever a filter changes.
  const [prevFilters, setPrevFilters] = useState({ type, ingredientId });
  if (prevFilters.type !== type || prevFilters.ingredientId !== ingredientId) {
    setPrevFilters({ type, ingredientId });
    setPagination((prev) => ({ ...prev, page: DEFAULT_PAGE }));
    setIsLoading(true);
  }

  useEffect(() => {
    let isCancelled = false;

    getStockTransactions({ ...pagination, type, ingredientId })
      .then((result) => {
        if (isCancelled) return;
        setTransactions(result.data);
        setMeta(result.meta);
        setError(null);
      })
      .catch((err) => {
        if (isCancelled) return;
        setTransactions([]);
        setError(err);
      })
      .finally(() => {
        if (!isCancelled) setIsLoading(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [pagination, type, ingredientId, refreshTick]);

  const handlePageChange = useCallback((page, limit) => {
    setIsLoading(true);
    setPagination({ page, limit });
  }, []);

  const refetch = useCallback(() => {
    setIsLoading(true);
    setError(null);
    setRefreshTick((prev) => prev + 1);
  }, []);

  return { transactions, meta, isLoading, error, handlePageChange, refetch };
}
