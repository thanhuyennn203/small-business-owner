import { useCallback, useEffect, useState } from 'react';
import { getCategory } from '../../../services/categoryService';

// Loads one category together with its active ingredients (GET /api/categories/:id)
export function useCategoryDetail(id) {
  const [category, setCategory] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    let isCancelled = false;

    getCategory(id)
      .then((result) => {
        if (isCancelled) return;
        setCategory(result.data);
        setError(null);
      })
      .catch((err) => {
        if (isCancelled) return;
        setCategory(null);
        setError(err);
      })
      .finally(() => {
        if (isCancelled) return;
        setIsLoading(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [id, refreshTick]);

  const refetch = useCallback(() => {
    setIsLoading(true);
    setRefreshTick((prev) => prev + 1);
  }, []);

  return { category, isLoading, error, refetch };
}
