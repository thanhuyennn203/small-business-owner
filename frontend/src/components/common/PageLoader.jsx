import { Spin } from 'antd';

export function PageLoader() {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: '72px 0' }}>
      <Spin size="large" />
    </div>
  );
}
