import { PlusOutlined } from '@ant-design/icons';
import { App, Button, Card, Space, Tag } from 'antd';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EmptyState } from '../../../components/common/EmptyState';
import { ErrorState } from '../../../components/common/ErrorState';
import { PageLoader } from '../../../components/common/PageLoader';
import { ROUTES } from '../../../constants/routes';
import { TRANSACTION_TYPES } from '../../../constants/stockTransaction';
import { useAuth } from '../../../hooks/useAuth';
import { useStockAlerts } from '../../../hooks/useStockAlerts';
import { getDisplayFirstName, getGreetingByHour } from '../../../utils/dashboardHelpers';
import { StockTransactionModal } from '../../stock-history/components/StockTransactionModal';
import { DashboardAlertBanner } from '../components/DashboardAlertBanner';
import { DashboardKpiCards } from '../components/DashboardKpiCards';
import { LowStockPriorityCard } from '../components/LowStockPriorityCard';
import { RecentActivitiesCard } from '../components/RecentActivitiesCard';
import { StockMovementChart } from '../components/StockMovementChart';
import { StockStatusChart } from '../components/StockStatusChart';
import chartStyles from '../components/DashboardCharts.module.css';
import listStyles from '../components/DashboardLists.module.css';
import styles from '../components/Dashboard.module.css';
import { useDashboardSummary } from '../hooks/useDashboardSummary';
import { useStockMovement } from '../hooks/useStockMovement';

const IS_MOCK_MODE = import.meta.env.VITE_USE_MOCK === 'true';
const CLOSED_STOCK_MODAL = {
  open: false,
  initialType: undefined,
  initialIngredientId: undefined,
};

export function DashboardPage() {
  const navigate = useNavigate();
  const { message } = App.useApp();
  const { user } = useAuth();
  const { openStockAlerts } = useStockAlerts();
  const [dismissedBanner, setDismissedBanner] = useState(null);
  const [prevAlertCounts, setPrevAlertCounts] = useState({
    total: 0,
    outOfStock: 0,
    itemIdsKey: '',
  });
  const [stockModalState, setStockModalState] = useState(CLOSED_STOCK_MODAL);

  const { kpis, restock, recentActivities, isLoading, hasLoadedOnce, error, refetch } =
    useDashboardSummary();
  const stockMovement = useStockMovement();

  const currentRestockTotal = Number(restock?.total ?? 0);
  const currentOutOfStock = Number(kpis?.out_of_stock ?? 0);
  const currentItemIds = (restock?.items ?? []).map((item) => item.ingredient_id);
  const currentItemIdsKey = currentItemIds.join(',');

  if (
    hasLoadedOnce &&
    (prevAlertCounts.total !== currentRestockTotal ||
      prevAlertCounts.outOfStock !== currentOutOfStock ||
      prevAlertCounts.itemIdsKey !== currentItemIdsKey)
  ) {
    setPrevAlertCounts({
      total: currentRestockTotal,
      outOfStock: currentOutOfStock,
      itemIdsKey: currentItemIdsKey,
    });
    if (dismissedBanner !== null) {
      const hasNewTopAlert =
        currentRestockTotal === dismissedBanner.total &&
        currentItemIds.some((id) => !dismissedBanner.itemIds.includes(id));

      if (
        currentRestockTotal === 0 ||
        currentRestockTotal > dismissedBanner.total ||
        currentOutOfStock > dismissedBanner.outOfStock ||
        hasNewTopAlert
      ) {
        setDismissedBanner(null);
      } else if (
        currentRestockTotal < dismissedBanner.total ||
        currentOutOfStock < dismissedBanner.outOfStock
      ) {
        setDismissedBanner({
          total: Math.min(dismissedBanner.total, currentRestockTotal),
          outOfStock: Math.min(dismissedBanner.outOfStock, currentOutOfStock),
          itemIds: currentItemIds,
        });
      }
    }
  }

  useEffect(() => {
    if (error && hasLoadedOnce) {
      message.error(error.message || 'Could not refresh dashboard data.');
    }
  }, [error, hasLoadedOnce, message]);

  const handleOpenAddIngredient = () =>
    navigate(ROUTES.INVENTORY, { state: { openAddModal: true } });

  const handleOpenUpdateStock = () =>
    setStockModalState({
      open: true,
      initialType: undefined,
      initialIngredientId: undefined,
    });

  const handleOpenStockIn = (item) =>
    setStockModalState({
      open: true,
      initialType: TRANSACTION_TYPES.IN,
      initialIngredientId: item.ingredient_id,
    });

  const handleCloseStockModal = () => setStockModalState(CLOSED_STOCK_MODAL);

  const greeting = `${getGreetingByHour()}, ${getDisplayFirstName(user)}`;
  const isEmptyShop =
    hasLoadedOnce &&
    kpis.total_active === 0 &&
    kpis.transactions_7d === 0 &&
    recentActivities.length === 0;

  const renderContent = () => {
    if (isLoading && !hasLoadedOnce) {
      return <PageLoader />;
    }

    if (error && !hasLoadedOnce) {
      return (
        <Card className={styles.stateCard}>
          <ErrorState title="Failed to load dashboard" error={error} onRetry={refetch} />
        </Card>
      );
    }

    if (isEmptyShop) {
      return (
        <>
          <DashboardKpiCards kpis={kpis} />
          <Card className={styles.stateCard}>
            <EmptyState
              description="No inventory data yet. Add your first ingredient to start tracking stock."
              actionText="Add ingredient"
              onAction={handleOpenAddIngredient}
            />
          </Card>
        </>
      );
    }

    return (
      <>
        <DashboardAlertBanner
          restock={restock}
          isDismissed={Boolean(dismissedBanner)}
          onDismiss={() =>
            setDismissedBanner({
              total: currentRestockTotal,
              outOfStock: currentOutOfStock,
              itemIds: currentItemIds,
            })
          }
        />

        <DashboardKpiCards kpis={kpis} />

        <div className={chartStyles.chartGrid}>
          <StockMovementChart
            days={stockMovement.days}
            isLoading={stockMovement.isLoading}
            error={stockMovement.error}
            onRetry={stockMovement.refetch}
          />
          <StockStatusChart kpis={kpis} />
        </div>

        <section className={listStyles.listsGrid} aria-label="Restock priority and recent activity">
          <LowStockPriorityCard
            items={restock.items}
            onStockIn={handleOpenStockIn}
            onViewAll={openStockAlerts}
          />
          <RecentActivitiesCard activities={recentActivities} />
        </section>
      </>
    );
  };

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div className={styles.greetingBlock}>
          <h1 className={styles.greetingTitle}>{greeting}</h1>
          <p className={styles.greetingSubtitle}>
            Here is what is happening in your shop&apos;s stock today.
          </p>
        </div>

        <Space wrap className={styles.headerActions}>
          {IS_MOCK_MODE && <Tag color="gold">Mock Mode</Tag>}
          <Button onClick={handleOpenUpdateStock}>Update stock</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={handleOpenAddIngredient}>
            Add Ingredient
          </Button>
        </Space>
      </header>

      {renderContent()}

      <StockTransactionModal
        open={stockModalState.open}
        initialType={stockModalState.initialType}
        initialIngredientId={stockModalState.initialIngredientId}
        onClose={handleCloseStockModal}
        onSuccess={handleCloseStockModal}
      />
    </main>
  );
}
