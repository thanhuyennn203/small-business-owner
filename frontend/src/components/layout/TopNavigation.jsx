import { Avatar, Breadcrumb, Layout, Typography } from 'antd';
import { UserOutlined } from '@ant-design/icons';
import { Link, useLocation } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';
import styles from './TopNavigation.module.css';

const PAGE_TITLES = {
  [ROUTES.DASHBOARD]: 'Dashboard',
  [ROUTES.INVENTORY]: 'Inventory',
  [ROUTES.CATEGORIES]: 'Categories',
  [ROUTES.HISTORY]: 'Stock History',
};

export function TopNavigation() {
  const { pathname } = useLocation();
  const title = PAGE_TITLES[pathname] ?? 'Page';
  const date = new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date());

  return (
    <Layout.Header className={styles['top-navigation']}>
      <Breadcrumb
        items={[
          { title: <Link to={ROUTES.DASHBOARD}>Home</Link> },
          { title },
        ]}
      />
      <div className={styles['tools']}>
        <Typography.Text className={styles['date']} type="secondary">
          {date}
        </Typography.Text>
        <button className={styles['profile']} type="button" aria-label="User profile">
          {/* TODO(Auth) */}
          <Avatar className={styles['avatar']} size={30} icon={<UserOutlined />} />
        </button>
      </div>
    </Layout.Header>
  );
}
