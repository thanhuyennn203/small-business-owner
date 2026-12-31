import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_PAGE } from '../../../constants/pagination';
import { getCategories } from '../../../services/categoryService';

const CATEGORY_PAGE_SIZE = 5;

export function useCategories({ isDeleted = false } = {}) {
  const [categories, setCategories] = useState([]);
  const [meta, setMeta] = useState({
    page: DEFAULT_PAGE,
    limit: CATEGORY_PAGE_SIZE,
    total: 0,
    totalPages: 1,
  });
  const [page, setPage] = useState(DEFAULT_PAGE);
  const [limit, setLimit] = useState(CATEGORY_PAGE_SIZE);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    let isCancelled = false;

    getCategories({ page, limit, isDeleted })
      .then((result) => {
        if (isCancelled) return;
        setCategories(result.data);
        setMeta(result.meta);
        setError(null);
      })
      .catch((err) => {
        if (isCancelled) return;
        setCategories([]);
        setError(err);
      })
      .finally(() => {
        if (isCancelled) return;
        setIsLoading(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [page, limit, isDeleted, refreshTick]);

  const handlePageChange = useCallback(
    (nextPage, nextLimit) => {
      setIsLoading(true);
      setError(null);
      setPage(nextLimit !== limit ? DEFAULT_PAGE : nextPage);
      setLimit(nextLimit);
    },
    [limit]
  );

  const refetch = useCallback(() => {
    setIsLoading(true);
    setError(null);
    setRefreshTick((prev) => prev + 1);
  }, []);

  return {
    categories,
    meta,
    isLoading,
    error,
    handlePageChange,
    refetch,
  };
}
