import { Card, Space } from 'antd';
import { EmptyState } from '../../../components/common/EmptyState';
import { PageHeader } from '../../../components/layout/PageHeader';

export function NavigationPlaceholderPage({ title, description }) {
  return (
    <div style={{ maxWidth: 1040, margin: '0 auto' }}>
      <Space orientation="vertical" size="large" style={{ width: '100%' }}>
        <PageHeader title={title} description={description} />
        <Card>
          <EmptyState description="This section is ready for content. Use the sidebar to open another section." />
        </Card>
      </Space>
    </div>
  );
}
