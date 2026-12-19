import { AppstoreOutlined, CoffeeOutlined, HistoryOutlined } from '@ant-design/icons';
import { Layout, Menu, Typography } from 'antd';
import { useLocation, useNavigate } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';

const MENU_ITEMS = [
  {
    key: ROUTES.CATEGORIES,
    icon: <AppstoreOutlined />,
    label: 'Categories',
  },
  {
    key: ROUTES.HISTORY,
    icon: <HistoryOutlined />,
    label: 'Stock History',
  },
];

export function Sidebar() {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  return (
    <Layout.Sider
      width={230}
      theme="light"
      breakpoint="lg"
      collapsedWidth="0"
      style={{ borderRight: '1px solid var(--color-cream)' }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '20px 18px',
          borderBottom: '1px solid var(--color-cream)',
        }}
      >
        <div
          style={{
            width: 34,
            height: 34,
            borderRadius: 8,
            backgroundColor: 'var(--color-primary)',
            color: 'var(--color-bg-card)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 18,
            flexShrink: 0,
          }}
        >
          <CoffeeOutlined />
        </div>
        <div>
          <Typography.Title level={5} style={{ margin: 0, lineHeight: 1.2 }}>
            Boba Tea&amp;Coffee
          </Typography.Title>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            Inventory System
          </Typography.Text>
        </div>
      </div>

      <Menu
        mode="inline"
        selectedKeys={[pathname]}
        items={MENU_ITEMS}
        onClick={({ key }) => navigate(key)}
        style={{ borderInlineEnd: 0, padding: '8px 6px' }}
      />
    </Layout.Sider>
  );
}
