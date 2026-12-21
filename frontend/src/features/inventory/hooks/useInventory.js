import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_LIMIT, DEFAULT_PAGE } from '../../../constants/pagination';
import { getIngredients } from '../../../services/ingredientService';

export function useInventory({ isDeleted = false } = {}) {
  const [ingredients, setIngredients] = useState([]);
  const [meta, setMeta] = useState({
    page: DEFAULT_PAGE,
    limit: DEFAULT_LIMIT,
    total: 0,
    totalPages: 1,
  });
  const [page, setPage] = useState(DEFAULT_PAGE);
  const [limit, setLimit] = useState(DEFAULT_LIMIT);
  const [error, setError] = useState(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [loadedRequest, setLoadedRequest] = useState(null);
  const requestKey = JSON.stringify([page, limit, refreshTick, isDeleted]);

  useEffect(() => {
    let isCancelled = false;

    getIngredients({ page, limit, is_deleted: isDeleted })
      .then((result) => {
        if (isCancelled) return;
        if (result.meta.totalPages > 0 && page > result.meta.totalPages) {
          setPage(result.meta.totalPages);
          return;
        }
        setIngredients(result.data);
        setMeta(result.meta);
        setError(null);
        setLoadedRequest(requestKey);
      })
      .catch((requestError) => {
        if (isCancelled) return;
        setIngredients([]);
        setError(requestError);
        setLoadedRequest(requestKey);
      });

    return () => {
      isCancelled = true;
    };
  }, [page, limit, refreshTick, requestKey, isDeleted]);

  const changePage = useCallback(
    (nextPage, nextLimit = limit) => {
      setPage(nextPage);
      setLimit(nextLimit);
    },
    [limit]
  );

  const refetch = useCallback(() => {
    setError(null);
    setRefreshTick((current) => current + 1);
  }, []);

  return {
    ingredients,
    meta,
    page,
    limit,
    isLoading: loadedRequest !== requestKey,
    error,
    changePage,
    setPage,
    refetch,
  };
}
