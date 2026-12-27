import { LogoutOutlined, UserOutlined } from '@ant-design/icons';
import { App, Avatar, Breadcrumb, Dropdown, Layout, Typography } from 'antd';
import { useCallback, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';
import { useAuth } from '../../hooks/useAuth';
import { useBreadcrumbLabel } from '../../hooks/useBreadcrumb';
import { getUserInitials, resolveUploadUrl } from '../../utils/profileHelpers';
import styles from './TopNavigation.module.css';

const PAGE_TITLES = {
  [ROUTES.DASHBOARD]: 'Dashboard',
  [ROUTES.INVENTORY]: 'Inventory',
  [ROUTES.CATEGORIES]: 'Categories',
  [ROUTES.HISTORY]: 'Stock History',
  [ROUTES.PROFILE]: 'Profile Settings',
};

const PROFILE_SETTINGS_MENU_KEY = 'profile-settings';
const LOGOUT_MENU_KEY = 'logout';

export function TopNavigation() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { message } = App.useApp();
  const { user, logout } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  // Extra last level set by the page, e.g. the category name on /categories/3
  const pageLabel = useBreadcrumbLabel();

  // Child pages such as /categories/3 use their parent page title, as a link back to it
  const parentPath = `/${pathname.split('/')[1]}`;
  const isChildPage = !PAGE_TITLES[pathname] && Boolean(PAGE_TITLES[parentPath]);
  const title = PAGE_TITLES[pathname] ?? PAGE_TITLES[parentPath] ?? 'Page';
  const date = new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date());

  const handleMenuClick = useCallback(
    ({ key }) => {
      if (key === PROFILE_SETTINGS_MENU_KEY) {
        setIsMenuOpen(false);
        navigate(ROUTES.PROFILE);
        return;
      }

      if (key === LOGOUT_MENU_KEY) {
        setIsMenuOpen(false);
        logout();
        message.success('Logged out successfully.');
        navigate(ROUTES.LOGIN, { replace: true });
      }
    },
    [logout, message, navigate]
  );

  const menuItems = useMemo(
    () => [
      {
        key: 'user-info',
        type: 'group',
        label: (
          <div className={styles['user-info']}>
            <span className={styles['user-name']}>{user?.name || 'Account'}</span>
            <span className={styles['user-email']}>{user?.email || 'Signed in'}</span>
          </div>
        ),
      },
      {
        type: 'divider',
      },
      {
        key: PROFILE_SETTINGS_MENU_KEY,
        icon: <UserOutlined aria-hidden="true" />,
        label: 'Profile settings',
        className: styles['menu-item'],
      },
      {
        key: LOGOUT_MENU_KEY,
        icon: <LogoutOutlined aria-hidden="true" />,
        label: 'Log out',
        danger: true,
        className: styles['menu-item'],
      },
    ],
    [user?.email, user?.name]
  );

  const profileAriaLabel = user?.name ? `Account menu for ${user.name}` : 'Account menu';
  const userInitials = getUserInitials(user?.name);
  const avatarSrc = resolveUploadUrl(user?.image);

  return (
    <Layout.Header className={styles['top-navigation']}>
      <Breadcrumb
        items={[
          { title: <Link to={ROUTES.DASHBOARD}>Home</Link> },
          {
            title: isChildPage ? <Link to={parentPath}>{title}</Link> : title,
          },
          ...(isChildPage && pageLabel ? [{ title: pageLabel }] : []),
        ]}
      />
      <div className={styles['tools']}>
        <Typography.Text className={styles['date']} type="secondary">
          {date}
        </Typography.Text>
        <Dropdown
          menu={{
            items: menuItems,
            onClick: handleMenuClick,
            className: styles['profile-menu'],
          }}
          trigger={['click']}
          placement="bottomRight"
          autoFocus
          open={isMenuOpen}
          onOpenChange={setIsMenuOpen}
        >
          <button
            className={styles['profile']}
            type="button"
            aria-label={profileAriaLabel}
            aria-haspopup="menu"
            aria-expanded={isMenuOpen}
          >
            <Avatar
              className={styles['avatar']}
              size={38}
              src={avatarSrc || undefined}
              icon={!avatarSrc && !userInitials ? <UserOutlined /> : undefined}
            >
              {userInitials || null}
            </Avatar>
          </button>
        </Dropdown>
      </div>
    </Layout.Header>
  );
}
