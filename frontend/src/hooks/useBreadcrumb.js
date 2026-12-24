import { createContext, useContext, useEffect } from 'react';

export const BreadcrumbContext = createContext(null);

/** Read the extra breadcrumb label that the current page set (for TopNavigation) */
export function useBreadcrumbLabel() {
  const context = useContext(BreadcrumbContext);

  if (!context) {
    throw new Error('useBreadcrumbLabel must be used within a BreadcrumbProvider');
  }

  return context.label;
}

/** Show a label as the last breadcrumb level while this page is open, e.g. a category name */
export function useBreadcrumb(label) {
  const context = useContext(BreadcrumbContext);

  if (!context) {
    throw new Error('useBreadcrumb must be used within a BreadcrumbProvider');
  }

  const { setLabel } = context;

  useEffect(() => {
    setLabel(label || null);
    // Clear it when the page closes, so the next page does not show it
    return () => setLabel(null);
  }, [label, setLabel]);
}
