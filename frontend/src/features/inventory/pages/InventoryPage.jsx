import { PlusOutlined } from '@ant-design/icons';
import { Alert, App, Button, Card, Form, Space, Tabs, Typography } from 'antd';
import { useEffect, useState } from 'react';
import { EmptyState } from '../../../components/common/EmptyState';
import { ErrorState } from '../../../components/common/ErrorState';
import { PageLoader } from '../../../components/common/PageLoader';
import { getCategories } from '../../../services/categoryService';
import { createIngredients } from '../../../services/ingredientService';
import { AddIngredientsModal } from '../components/AddIngredientsModal';
import { InventoryTable } from '../components/InventoryTable';
import { useInventory } from '../hooks/useInventory';
import styles from './InventoryPage.module.css';

export function InventoryPage() {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [categories, setCategories] = useState([]);
  const [categoryError, setCategoryError] = useState(null);
  const [selectedTab, setSelectedTab] = useState('active');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const { ingredients, meta, page, limit, isLoading, error, changePage, setPage, refetch } =
    useInventory();

  useEffect(() => {
    getCategories({ limit: 100 })
      .then((result) => {
        setCategories(result.data);
        setCategoryError(null);
      })
      .catch((requestError) => setCategoryError(requestError));
  }, []);

  const openAddForm = () => {
    form.resetFields();
    form.setFieldsValue({ ingredients: [{ minimum_stock: 0 }] });
    setSubmitError(null);
    setIsAddOpen(true);
  };

  const handleAddIngredient = async (values) => {
    const populatedRows = values.ingredients
      .map((row, sourceIndex) => ({ row, sourceIndex }))
      .filter(({ row }) => row?.name?.trim());
    const sourceIndexes = populatedRows.map(({ sourceIndex }) => sourceIndex);
    const rows = populatedRows.map(({ row }) => ({
      name: row.name.trim(),
      category_id: row.category_id,
      quantity: Number(row.quantity),
      unit: row.unit.trim(),
      minimum_stock: row.minimum_stock ?? 0,
    }));
    if (rows.length === 0) {
      setSubmitError('Enter at least one ingredient before saving.');
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);
    try {
      await createIngredients(rows);
      setIsAddOpen(false);
      setSelectedTab('active');
      setPage(1);
      refetch();
      message.success(
        `${rows.length} ${rows.length === 1 ? 'ingredient' : 'ingredients'} added to inventory.`
      );
    } catch (requestError) {
      if (requestError?.partialData?.length) {
        const createdCount = requestError.partialData.length;
        setIsAddOpen(false);
        setSelectedTab('active');
        setPage(1);
        refetch();
        message.error(
          `${createdCount} ${createdCount === 1 ? 'ingredient was' : 'ingredients were'} added before the next request failed. ${requestError.message}`
        );
        return;
      }

      const fieldErrors = (requestError?.errors || []).flatMap((item) => {
        const match = /^ingredients\.(\d+)\.(name|category_id|quantity|unit|minimum_stock)$/.exec(
          item.field || ''
        );
        if (!match) return [];
        const sourceIndex = sourceIndexes[Number(match[1])];
        return sourceIndex === undefined
          ? []
          : [{ name: ['ingredients', sourceIndex, match[2]], errors: [item.message] }];
      });
      if (fieldErrors.length) {
        form.setFields(fieldErrors);
        setSubmitError(requestError?.message || 'Review the highlighted ingredient rows.');
      } else {
        setSubmitError(requestError?.message || 'Unable to add ingredient. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderTable = () => {
    if (error) {
      return <ErrorState title="Could not load inventory" error={error} onRetry={refetch} />;
    }
    if (isLoading && ingredients.length === 0) return <PageLoader />;
    if (!isLoading && meta.total === 0) {
      return (
        <EmptyState
          description="Your inventory is empty"
          actionText="Add an ingredient"
          onAction={openAddForm}
        />
      );
    }
    return (
      <InventoryTable
        ingredients={ingredients}
        meta={meta}
        page={page}
        limit={limit}
        isLoading={isLoading}
        onPageChange={changePage}
        onRefresh={refetch}
        categories={categories}
      />
    );
  };

  return (
    <main className={styles.page}>
      <header className={styles.pageHeader}>
        <div>
          <Typography.Title level={2} className={styles.pageTitle}>
            Inventory
          </Typography.Title>
          <Typography.Text type="secondary">
            Manage ingredients, stock levels, and low-stock alerts.
          </Typography.Text>
        </div>
        <Space wrap className={styles.headerActions}>
          <Button type="primary" icon={<PlusOutlined />} onClick={openAddForm}>
            Add ingredient
          </Button>
        </Space>
      </header>

      <Card className={styles.inventoryCard} styles={{ body: { padding: 0 } }}>
        <Tabs
          className={styles.tabs}
          activeKey={selectedTab}
          onChange={setSelectedTab}
          items={[
            { key: 'active', label: 'Active' },
            { key: 'deleted', label: 'Deleted' },
          ]}
        />
        {selectedTab === 'active' && (
          <div className={styles.cardContent}>
            {categoryError && (
              <Alert
                className={styles.categoryAlert}
                type="warning"
                showIcon
                title="Categories could not be loaded"
                description={categoryError.message}
              />
            )}
            {renderTable()}
          </div>
        )}
        {selectedTab === 'deleted' && (
          <EmptyState description="Deleted ingredients will be available soon." />
        )}
      </Card>

      <AddIngredientsModal
        open={isAddOpen}
        onCancel={() => setIsAddOpen(false)}
        onFinish={handleAddIngredient}
        isSubmitting={isSubmitting}
        form={form}
        categories={categories}
        error={submitError}
      />
    </main>
  );
}
