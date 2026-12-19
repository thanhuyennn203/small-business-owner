import { Badge, Card, Space, Typography } from 'antd';

export function DeleteGuideCard() {
  return (
    <Card title="How deleting works">
      <Space orientation="vertical">
        <Typography.Text type="secondary">
          A category can only be deleted when no ingredient uses it. Move or delete those
          ingredients first.
        </Typography.Text>
        <Badge status="success" text="0 items → can be deleted" />
        <Badge status="error" text="Has items → delete is disabled" />
      </Space>
    </Card>
  );
}
