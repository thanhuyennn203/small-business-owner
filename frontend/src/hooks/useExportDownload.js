import { App } from 'antd';
import { useRef, useState } from 'react';
import { EXPORT_UNAVAILABLE_MESSAGE, IS_EXPORT_AVAILABLE } from '../services/exportService';
import { downloadBlob } from '../utils/downloadBlob';

function getFailureMessage(error) {
  if (error.status >= 500) return 'Export failed. Please try again later.';
  // A rejected filter is explained in errors, its message is only "Validation failed"
  return error.errors?.[0]?.message || error.message || 'Export failed. Please try again.';
}

/**
 * Shared download flow of every Export button: loading state, saving the file, error message.
 * exportFile is a function of exportService that resolves to { blob, fileName }.
 */
export function useExportDownload(exportFile) {
  const { message } = App.useApp();
  const [isExporting, setIsExporting] = useState(false);
  // State only updates on the next render, so a very fast second click needs a ref
  const isRunning = useRef(false);

  const startExport = async (filters) => {
    if (isRunning.current) return;
    if (!IS_EXPORT_AVAILABLE) {
      message.info(EXPORT_UNAVAILABLE_MESSAGE);
      return;
    }

    isRunning.current = true;
    setIsExporting(true);
    try {
      const { blob, fileName } = await exportFile(filters);
      downloadBlob(blob, fileName);
      message.success(`Exported ${fileName}`);
    } catch (error) {
      message.error(getFailureMessage(error));
    } finally {
      isRunning.current = false;
      setIsExporting(false);
    }
  };

  return { isExporting, startExport };
}
