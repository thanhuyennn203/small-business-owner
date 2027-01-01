import { Layout, Menu, Typography } from 'antd';
import { CoffeeOutlined } from '@ant-design/icons';
import { useLocation, useNavigate } from 'react-router-dom';
import { MENU_ITEMS } from '../../constants/menuItems.jsx';
import { ROUTES } from '../../constants/routes';
import { StockAlertBadge } from '../../features/stock-alerts/components/StockAlertBadge';
import styles from './Sidebar.module.css';

export function Sidebar() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  // Child pages such as /categories/3 keep their parent menu item selected
  const selectedKey = MENU_ITEMS.find(
    (item) => pathname === item.key || pathname.startsWith(`${item.key}/`)
  )?.key;
  const menuItems = MENU_ITEMS.map((item) =>
    item.key === ROUTES.INVENTORY
      ? {
          ...item,
          label: (
            <span className={styles.menuItemLabel}>
              <span>Inventory</span>
              <StockAlertBadge />
            </span>
          ),
        }
      : item
  );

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
        selectedKeys={selectedKey ? [selectedKey] : []}
        items={menuItems}
        onClick={({ key }) =>
          navigate(key === ROUTES.INVENTORY ? { pathname: key, search: '' } : key)
        }
      />
    </Layout.Sider>
  );
}
