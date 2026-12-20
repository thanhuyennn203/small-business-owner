import { Layout, Menu, Typography } from 'antd';
import { CoffeeOutlined } from '@ant-design/icons';
import { useLocation, useNavigate } from 'react-router-dom';
import { MENU_ITEMS } from '../../constants/menuItems.jsx';
import styles from './Sidebar.module.css';

export function Sidebar() {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  return (
    <Layout.Sider
      className={styles['app-sidebar']}
      width={230}
      theme="light"
      breakpoint="lg"
      collapsedWidth={0}
    >
      <div className={styles['sidebar-brand']}>
        <div className={styles['sidebar-brandIcon']} aria-hidden="true">
          <CoffeeOutlined />
        </div>
        <div className={styles['sidebar-brandCopy']}>
          <Typography.Text strong>Boba Tea&amp;Coffee</Typography.Text>
          <Typography.Text type="secondary">Inventory Management</Typography.Text>
        </div>
      </div>

      <Typography.Text className={styles['sidebar-sectionLabel']} type="secondary">
        Main Menu
      </Typography.Text>
      <Menu
        className={styles['sidebar-menu']}
        mode="inline"
        selectedKeys={[pathname]}
        items={MENU_ITEMS}
        onClick={({ key }) => navigate(key)}
      />
    </Layout.Sider>
  );
}
