import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { DEFAULT_LIMIT, DEFAULT_PAGE } from '../../../constants/pagination';
import { STOCK_STATUS } from '../../../constants/stockStatus';
import { getIngredients } from '../../../services/ingredientService';
import { INVENTORY_CHANGED_EVENT } from '../../../services/inventoryEvents';

function parsePositiveInteger(value, fallback) {
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export function useInventory() {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedTab = searchParams.get('tab') === 'deleted' ? 'deleted' : 'active';
  const isDeleted = selectedTab === 'deleted';
  const requestedLimit = parsePositiveInteger(searchParams.get('limit'), DEFAULT_LIMIT);
  const limit = requestedLimit <= 100 ? requestedLimit : DEFAULT_LIMIT;
  const requestedPage = parsePositiveInteger(searchParams.get('page'), DEFAULT_PAGE);
  const page = Number.isSafeInteger((requestedPage - 1) * limit) ? requestedPage : DEFAULT_PAGE;
  const search = searchParams.get('search')?.trim() || '';
  const requestedCategoryId = parsePositiveInteger(searchParams.get('category_id'), null);
  const categoryId =
    requestedCategoryId !== null && requestedCategoryId <= 2147483647 ? requestedCategoryId : null;
  const rawStatus = searchParams.get('status');
  const status = Object.values(STOCK_STATUS).includes(rawStatus) ? rawStatus : null;

  const [ingredients, setIngredients] = useState([]);
  const [meta, setMeta] = useState({
    page: DEFAULT_PAGE,
    limit: DEFAULT_LIMIT,
    total: 0,
    totalPages: 1,
  });
  const [loadedIsDeleted, setLoadedIsDeleted] = useState(null);
  const [error, setError] = useState(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [loadedRequest, setLoadedRequest] = useState(null);
  const requestKey = JSON.stringify([
    page,
    limit,
    refreshTick,
    isDeleted,
    search,
    categoryId,
    status,
  ]);

  const updateParams = useCallback(
    (updates, options) => {
      setSearchParams((currentParams) => {
        const nextParams = new URLSearchParams(currentParams);
        Object.entries(updates).forEach(([key, value]) => {
          const isDefault =
            (key === 'page' && Number(value) === DEFAULT_PAGE) ||
            (key === 'limit' && Number(value) === DEFAULT_LIMIT) ||
            (key === 'tab' && value === 'active');

          if (value === undefined || value === null || value === '' || isDefault) {
            nextParams.delete(key);
          } else {
            nextParams.set(key, String(value));
          }
        });
        return nextParams;
      }, options);
    },
    [setSearchParams]
  );

  const setPage = useCallback((nextPage) => updateParams({ page: nextPage }), [updateParams]);

  useEffect(() => {
    let isCancelled = false;

    getIngredients({
      page,
      limit,
      is_deleted: isDeleted,
      category_id: isDeleted ? undefined : categoryId,
      status: isDeleted ? undefined : status,
      search,
    })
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
        setLoadedIsDeleted(isDeleted);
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
  }, [page, limit, requestKey, isDeleted, categoryId, status, search, setPage]);

  const changePage = useCallback(
    (nextPage, nextLimit = limit) => {
      updateParams({ page: nextPage, limit: nextLimit });
    },
    [limit, updateParams]
  );

  const refetch = useCallback(() => {
    setError(null);
    setRefreshTick((current) => current + 1);
  }, [setError, setRefreshTick]);

  useEffect(() => {
    window.addEventListener(INVENTORY_CHANGED_EVENT, refetch);
    return () => window.removeEventListener(INVENTORY_CHANGED_EVENT, refetch);
  }, [refetch]);

  const changeSearch = useCallback(
    (nextSearch) => {
      const normalizedSearch = typeof nextSearch === 'string' ? nextSearch.trim() : '';
      updateParams({ search: normalizedSearch, page: DEFAULT_PAGE }, { replace: true });
    },
    [updateParams]
  );

  const changeCategory = useCallback(
    (nextCategoryId) => {
      updateParams({ category_id: nextCategoryId, page: DEFAULT_PAGE });
    },
    [updateParams]
  );

  const changeStatus = useCallback(
    (nextStatus) => {
      updateParams({ status: nextStatus, page: DEFAULT_PAGE });
    },
    [updateParams]
  );

  const changeTab = useCallback(
    (nextTab) => {
      updateParams({ tab: nextTab, page: DEFAULT_PAGE });
    },
    [updateParams]
  );

  const clearFilters = useCallback(() => {
    updateParams({
      search: null,
      category_id: null,
      status: null,
      page: DEFAULT_PAGE,
    });
  }, [updateParams]);

  return {
    ingredients,
    meta,
    page,
    limit,
    search,
    categoryId,
    status,
    selectedTab,
    isLoading: loadedRequest !== requestKey,
    isLoadingNewList: loadedIsDeleted !== isDeleted,
    error,
    changePage,
    changeSearch,
    changeCategory,
    changeStatus,
    changeTab,
    clearFilters,
    setPage,
    refetch,
  };
}
