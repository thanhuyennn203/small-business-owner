import { PlusOutlined } from '@ant-design/icons';
import { App, Button, Card, Space, Tag } from 'antd';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EmptyState } from '../../../components/common/EmptyState';
import { ErrorState } from '../../../components/common/ErrorState';
import { PageLoader } from '../../../components/common/PageLoader';
import { ROUTES } from '../../../constants/routes';
import { useAuth } from '../../../hooks/useAuth';
import { getDisplayFirstName, getGreetingByHour } from '../../../utils/dashboardHelpers';
import { StockTransactionModal } from '../../stock-history/components/StockTransactionModal';
import { DashboardAlertBanner } from '../components/DashboardAlertBanner';
import { DashboardKpiCards } from '../components/DashboardKpiCards';
import { StockMovementChart } from '../components/StockMovementChart';
import { StockStatusChart } from '../components/StockStatusChart';
import chartStyles from '../components/DashboardCharts.module.css';
import styles from '../components/Dashboard.module.css';
import { useDashboardSummary } from '../hooks/useDashboardSummary';
import { useStockMovement } from '../hooks/useStockMovement';

const IS_MOCK_MODE = import.meta.env.VITE_USE_MOCK === 'true';

export function DashboardPage() {
  const navigate = useNavigate();
  const { message } = App.useApp();
  const { user } = useAuth();
  const [isBannerDismissed, setIsBannerDismissed] = useState(false);
  const [isUpdateStockOpen, setIsUpdateStockOpen] = useState(false);

  const { kpis, restock, recentActivities, isLoading, hasLoadedOnce, error, refetch } =
    useDashboardSummary();
  const stockMovement = useStockMovement();

  useEffect(() => {
    if (error && hasLoadedOnce) {
      message.error(error.message || 'Could not refresh dashboard data.');
    }
  }, [error, hasLoadedOnce, message]);

  const handleOpenAddIngredient = () =>
    navigate(ROUTES.INVENTORY, { state: { openAddModal: true } });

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
          isDismissed={isBannerDismissed}
          onDismiss={() => setIsBannerDismissed(true)}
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

        {/* TODO(SBO-73): Add Low Stock Priority and Recent Activities lists (reuse `restock`, `recentActivities`) */}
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
          <Button onClick={() => setIsUpdateStockOpen(true)}>Update stock</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={handleOpenAddIngredient}>
            Add Ingredient
          </Button>
        </Space>
      </header>

      {renderContent()}

      <StockTransactionModal
        open={isUpdateStockOpen}
        onClose={() => setIsUpdateStockOpen(false)}
        onSuccess={() => setIsUpdateStockOpen(false)}
      />
    </main>
  );
}
