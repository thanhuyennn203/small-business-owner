import { Layout } from 'antd';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { TopNavigation } from './TopNavigation';
import styles from './MainLayout.module.css';
import { BreadcrumbProvider } from '../../contexts/BreadcrumbContext';
import { StockAlertsProvider } from '../../contexts/StockAlertsContext';

export function MainLayout() {
  return (
    <BreadcrumbProvider>
      <StockAlertsProvider>
        <Layout className={styles['app-shell']}>
          <Sidebar />
          <Layout className={styles['app-main']}>
            <TopNavigation />
            <Layout.Content className={styles['app-content']}>
              <Outlet />
            </Layout.Content>
          </Layout>
        </Layout>
      </StockAlertsProvider>
    </BreadcrumbProvider>
  );
}
