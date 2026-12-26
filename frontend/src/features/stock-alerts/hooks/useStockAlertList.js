import { useCallback, useEffect, useRef, useState } from 'react';
import { INVENTORY_CHANGED_EVENT } from '../../../services/inventoryEvents';
import { getStockAlerts } from '../../../services/stockAlertService';

/** Appends the next page. Skips it if the list was refreshed back to page 1 in the meantime. */
function appendPage(current, next) {
  if (current.page !== next.page - 1) return current;
  const loadedIds = new Set(current.items.map((item) => item.ingredientId));
  const newItems = next.items.filter((item) => !loadedIds.has(item.ingredientId));
  return { ...next, items: [...current.items, ...newItems] };
}

/**
 * Loads GET /api/stock-alerts for the badge (total) and the pop-up (items, "Load more").
 * Goes back to page 1 whenever stock changes (add, edit, delete, restore, IN, OUT, COUNT).
 */
export function useStockAlertList() {
  const [alerts, setAlerts] = useState(null);
  const [error, setError] = useState(null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState(null);
  const latestRefreshId = useRef(0);

  const refresh = useCallback(() => {
    const refreshId = ++latestRefreshId.current;

    getStockAlerts()
      .then((firstPage) => {
        if (refreshId !== latestRefreshId.current) return;
        setAlerts(firstPage);
        setError(null);
        setLoadMoreError(null);
      })
      .catch((requestError) => {
        if (refreshId !== latestRefreshId.current) return;
        setError(requestError);
      });
  }, []);

  useEffect(() => {
    refresh();
    window.addEventListener(INVENTORY_CHANGED_EVENT, refresh);
    return () => window.removeEventListener(INVENTORY_CHANGED_EVENT, refresh);
  }, [refresh]);

  /** Reloads page 1 without the old error: shows the last list, or the loader if there is none. */
  const retry = useCallback(() => {
    setError(null);
    refresh();
  }, [refresh]);

  const loadMore = async () => {
    if (isLoadingMore || !alerts) return;
    const refreshId = latestRefreshId.current;
    setIsLoadingMore(true);
    setLoadMoreError(null);
    try {
      const nextPage = await getStockAlerts({ page: alerts.page + 1 });
      // Stock changed while this page was loading, so it belongs to the old list
      if (refreshId !== latestRefreshId.current) return;
      setAlerts((current) => appendPage(current, nextPage));
    } catch (requestError) {
      if (refreshId !== latestRefreshId.current) return;
      setLoadMoreError(requestError);
    } finally {
      setIsLoadingMore(false);
    }
  };

  return {
    total: alerts?.total ?? 0,
    items: alerts?.items ?? [],
    hasMore: alerts !== null && alerts.page < alerts.totalPages,
    isLoading: alerts === null && error === null,
    error,
    isLoadingMore,
    loadMoreError,
    retry,
    loadMore,
  };
}
