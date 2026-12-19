import { Layout, Menu, Typography } from 'antd';
import { useLocation, useNavigate } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';
import '../../styles/Sidebar.css';
import {
  CoffeeOutlined,
  TagOutlined,
  ClockCircleOutlined,
  AppstoreOutlined,
  CodeSandboxOutlined,
} from '@ant-design/icons';

export function Sidebar() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const menuItems = [
    {
      key: ROUTES.DASHBOARD,
      icon: <AppstoreOutlined size={18} />,
      label: 'Dashboard',
    },
    {
      key: ROUTES.INVENTORY,
      icon: <CodeSandboxOutlined size={18} />,
      label: 'Inventory',
    },
    {
      key: ROUTES.CATEGORIES,
      icon: <TagOutlined size={18} />,
      label: 'Categories',
    },
    {
      key: ROUTES.HISTORY,
      icon: <ClockCircleOutlined size={18} />,
      label: 'Stock History',
    },
  ];

  return (
    <Layout.Sider
      className="app-sidebar"
      width={230}
      theme="light"
      breakpoint="lg"
      collapsedWidth={0}
    >
      <div className="sidebar__brand">
        <div className="sidebar__brand-icon" aria-hidden="true">
          <CoffeeOutlined />
        </div>
        <div className="sidebar__brand-copy">
          <Typography.Text strong>Boba Tea&amp;Coffee</Typography.Text>
          <Typography.Text type="secondary">Inventory Management</Typography.Text>
        </div>
      </div>

      <Typography.Text className="sidebar__section-label" type="secondary">
        Main Menu
      </Typography.Text>
      <Menu
        className="sidebar__menu"
        mode="inline"
        selectedKeys={[pathname]}
        items={menuItems}
        onClick={({ key }) => navigate(key)}
      />
    </Layout.Sider>
  );
}
