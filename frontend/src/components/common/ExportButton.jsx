import { DownloadOutlined } from '@ant-design/icons';
import { Button } from 'antd';

/** Export to Excel button of every list screen. isExporting comes from useExportDownload. */
export function ExportButton({ isExporting, disabled = false, onExport, className }) {
  return (
    <Button
      className={className}
      icon={<DownloadOutlined />}
      loading={isExporting}
      disabled={disabled || isExporting}
      title="Export to Excel"
      onClick={() => onExport()}
    >
      Export
    </Button>
  );
}
