import {
  AppstoreOutlined,
  ClockCircleOutlined,
  CodeSandboxOutlined,
  TagOutlined,
} from '@ant-design/icons';
import { ROUTES } from './routes';

export const MENU_ITEMS = [
  {
    key: ROUTES.DASHBOARD,
    icon: <AppstoreOutlined style={{ fontSize: 18 }} />,
    label: 'Dashboard',
  },
  {
    key: ROUTES.INVENTORY,
    icon: <CodeSandboxOutlined style={{ fontSize: 18 }} />,
    label: 'Inventory',
  },
  {
    key: ROUTES.CATEGORIES,
    icon: <TagOutlined style={{ fontSize: 18 }} />,
    label: 'Categories',
  },
  {
    key: ROUTES.HISTORY,
    icon: <ClockCircleOutlined style={{ fontSize: 18 }} />,
    label: 'Stock History',
  },
];