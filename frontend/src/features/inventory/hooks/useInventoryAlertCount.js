import { useCallback, useEffect, useRef, useState } from 'react';
import { getInventoryAlertCount } from '../../../services/ingredientService';
import { INVENTORY_CHANGED_EVENT } from '../../../services/inventoryEvents';

export function useInventoryAlertCount() {
  const [count, setCount] = useState(null);
  const requestId = useRef(0);

  const refresh = useCallback(() => {
    const currentRequestId = ++requestId.current;
    getInventoryAlertCount()
      .then((nextCount) => {
        if (currentRequestId === requestId.current) setCount(nextCount);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    refresh();
    window.addEventListener(INVENTORY_CHANGED_EVENT, refresh);
    return () => window.removeEventListener(INVENTORY_CHANGED_EVENT, refresh);
  }, [refresh]);

  return count;
}
