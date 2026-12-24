import { Space, Typography } from 'antd';

export function PageHeader({ title, description, actions }) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 12,
      }}
    >
      <div>
        <Typography.Title level={3} style={{ margin: 0 }}>
          {title}
        </Typography.Title>
        {description && (
          <Typography.Text style={{ color: 'var(--color-text-secondary)' }}>
            {description}
          </Typography.Text>
        )}
      </div>
      {actions && <Space>{actions}</Space>}
    </div>
  );
}
