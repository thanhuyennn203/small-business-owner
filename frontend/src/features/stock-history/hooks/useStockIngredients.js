import { useCallback, useEffect, useState } from 'react';
import { getStockIngredients } from '../../../services/stockTransactionService';

export function useStockIngredients({ isEnabled = true } = {}) {
  const [ingredients, setIngredients] = useState([]);
  const [isLoading, setIsLoading] = useState(isEnabled);
  const [error, setError] = useState(null);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    if (!isEnabled) return undefined;
    let isCancelled = false;

    getStockIngredients()
      .then((items) => {
        if (isCancelled) return;
        setIngredients(items);
        setError(null);
      })
      .catch((err) => {
        if (!isCancelled) setError(err);
      })
      .finally(() => {
        if (!isCancelled) setIsLoading(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [isEnabled, refreshTick]);

  const refetch = useCallback(() => {
    setIsLoading(true);
    setError(null);
    setRefreshTick((prev) => prev + 1);
  }, []);

  return { ingredients, isLoading, error, refetch };
}
