import { useEffect, useState } from 'react';
import { getStockIngredientById } from '../../../services/stockTransactionService';

/**
 * Fetches metadata for a single ingredient (active or soft-deleted) when
 * Stock History is opened for one ingredient via ?ingredientId=<id>.
 */
export function useStockIngredientDetail(ingredientId, refreshTick = 0) {
  const [state, setState] = useState({
    loadedKey: null,
    ingredient: null,
    error: null,
  });

  const requestKey = ingredientId ? `${ingredientId}:${refreshTick}` : null;

  useEffect(() => {
    if (!ingredientId || !requestKey) return undefined;
    let isCancelled = false;

    getStockIngredientById(ingredientId)
      .then((ingredient) => {
        if (isCancelled) return;
        setState({ loadedKey: requestKey, ingredient, error: null });
      })
      .catch((error) => {
        if (isCancelled) return;
        setState({ loadedKey: requestKey, ingredient: null, error });
      });

    return () => {
      isCancelled = true;
    };
  }, [ingredientId, requestKey]);

  if (!ingredientId) {
    return { ingredient: null, isLoading: false, error: null };
  }

  const isCurrent = state.loadedKey === requestKey;
  return {
    ingredient: isCurrent ? state.ingredient : null,
    isLoading: !isCurrent,
    error: isCurrent ? state.error : null,
  };
}
