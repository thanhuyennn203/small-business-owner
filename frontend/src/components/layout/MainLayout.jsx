import { Layout } from 'antd';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { TopNavigation } from './TopNavigation';
import '../../styles/MainLayout.css';

export function MainLayout() {
  return (
      <Layout className="app-shell">
        <Sidebar />
        <Layout className="app-main">
          <TopNavigation />
          <Layout.Content className="app-content">
            <Outlet />
          </Layout.Content>
        </Layout>
      </Layout>
  );
}
