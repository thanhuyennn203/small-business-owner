import { useMemo, useState } from 'react';
import { BreadcrumbContext } from '../hooks/useBreadcrumb';

/** Lets a page (inside the layout) pass a breadcrumb label up to TopNavigation */
export function BreadcrumbProvider({ children }) {
  const [label, setLabel] = useState(null);
  const value = useMemo(() => ({ label, setLabel }), [label]);

  return <BreadcrumbContext.Provider value={value}>{children}</BreadcrumbContext.Provider>;
}
