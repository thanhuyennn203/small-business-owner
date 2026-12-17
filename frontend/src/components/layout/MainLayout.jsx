import { Layout } from 'antd';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';

export function MainLayout() {
  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sidebar />
      <Layout>
        <Layout.Content style={{ padding: '28px 32px' }}>
          <Outlet />
        </Layout.Content>
      </Layout>
    </Layout>
  );
}
