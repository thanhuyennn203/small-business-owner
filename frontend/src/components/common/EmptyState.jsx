import { Button, Empty } from 'antd';

export function EmptyState({ description = 'No data available', actionText, onAction }) {
  return (
    <Empty description={description} style={{ padding: '32px 0' }}>
      {actionText && onAction && (
        <Button type="primary" onClick={onAction}>
          {actionText}
        </Button>
      )}
    </Empty>
  );
}
