import { ImportOutlined, PlusOutlined } from '@ant-design/icons';
import { Alert, App, Button, Card, Form, Space, Tabs, Typography } from 'antd';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { EmptyState } from '../../../components/common/EmptyState';
import { ErrorState } from '../../../components/common/ErrorState';
import { ExportButton } from '../../../components/common/ExportButton';
import { PageLoader } from '../../../components/common/PageLoader';
import { getCategories } from '../../../services/categoryService';
import {
  createIngredients,
  deleteIngredient,
  getIngredients,
  restoreIngredient,
  updateIngredient,
} from '../../../services/ingredientService';
import { INVENTORY_CHANGED_EVENT } from '../../../services/inventoryEvents';
import { AddIngredientsModal } from '../components/AddIngredientsModal';
import { DeletedIngredientsTable } from '../components/DeletedIngredientsTable';
import { EditIngredientModal } from '../components/EditIngredientModal';
import { ImportIngredientsModal } from '../components/ImportIngredientsModal';
import { InventoryTable } from '../components/InventoryTable';
import { StockTransactionModal } from '../../stock-history/components/StockTransactionModal';
import { useIngredientExport } from '../hooks/useIngredientExport';
import { useInventory } from '../hooks/useInventory';
import { formatQuantity } from '../../../utils/stockHelpers';
import styles from './InventoryPage.module.css';

export function InventoryPage() {
  const { message, modal } = App.useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const shouldOpenAddOnMount = Boolean(location.state?.openAddModal);
  const [form] = Form.useForm();
  const [editForm] = Form.useForm();
  const [categories, setCategories] = useState([]);
  const [allActiveIngredients, setAllActiveIngredients] = useState([]);
  const [categoryError, setCategoryError] = useState(null);
  const [categoryRefreshKey, setCategoryRefreshKey] = useState(0);
  const [filterRefreshKey, setFilterRefreshKey] = useState(0);
  const [isAddOpen, setIsAddOpen] = useState(shouldOpenAddOnMount);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [isStockModalOpen, setIsStockModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [editingIngredient, setEditingIngredient] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editError, setEditError] = useState(null);
  const [actionIngredientId, setActionIngredientId] = useState(null);
  const {
    ingredients,
    meta,
    page,
    limit,
    search,
    categoryId,
    status,
    selectedTab,
    isLoading,
    isLoadingNewList,
    error,
    changePage,
    changeSearch,
    changeCategory,
    changeStatus,
    changeTab,
    clearFilters,
    setPage,
    refetch,
  } = useInventory();
  const { isExporting, startExport } = useIngredientExport();

  useEffect(() => {
    let isCancelled = false;

    getCategories({ limit: 100 })
      .then((result) => {
        if (isCancelled) return;
        setCategories(result.data);
        setCategoryError(null);
      })
      .catch((requestError) => {
        if (!isCancelled) setCategoryError(requestError);
      });

    return () => {
      isCancelled = true;
    };
  }, [categoryRefreshKey]);

  useEffect(() => {
    let isCancelled = false;

    const loadAllActiveIngredients = () => {
      getIngredients({ page: 1, limit: 100, is_deleted: false })
        .then((result) => {
          if (!isCancelled) setAllActiveIngredients(result.data);
        })
        .catch(() => {
          // Keep previous options; the main table handles primary load errors.
        });
    };

    loadAllActiveIngredients();
    window.addEventListener(INVENTORY_CHANGED_EVENT, loadAllActiveIngredients);

    return () => {
      isCancelled = true;
      window.removeEventListener(INVENTORY_CHANGED_EVENT, loadAllActiveIngredients);
    };
  }, [filterRefreshKey]);

  useEffect(() => {
    if (!shouldOpenAddOnMount) return;
    form.resetFields();
    form.setFieldsValue({ ingredients: [{ minimum_stock: 0 }] });
    navigate(`${location.pathname}${location.search}`, { replace: true, state: null });
  }, [shouldOpenAddOnMount, form, navigate, location.pathname, location.search]);

  const openAddForm = () => {
    form.resetFields();
    form.setFieldsValue({ ingredients: [{ minimum_stock: 0 }] });
    setSubmitError(null);
    setIsAddOpen(true);
  };

  const handleAddValuesChange = (_, values) => {
    const hasIngredientName = values.ingredients?.some(
      (row) => typeof row?.name === 'string' && row.name.trim()
    );
    if (submitError === 'Enter at least one ingredient before saving.' && hasIngredientName) {
      setSubmitError(null);
    }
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
      ...(row.image ? { image: row.image } : {}),
    }));
    if (rows.length === 0) {
      setSubmitError('Enter at least one ingredient before saving.');
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const result = await createIngredients(rows);
      setIsAddOpen(false);
      changeTab('active');
      refetch();
      message.success(result?.message || 'Ingredients created');
    } catch (requestError) {
      if (requestError?.partialData?.length) {
        const createdCount = requestError.partialData.length;
        setIsAddOpen(false);
        changeTab('active');
        refetch();
        message.error(
          `${createdCount} ${createdCount === 1 ? 'ingredient was' : 'ingredients were'} added before the next request failed. ${requestError.message}`
        );
        return;
      }

      const fieldErrors = (requestError?.errors || []).flatMap((item) => {
        const match =
          /^ingredients(?:\[(\d+)\]|\.(\d+))\.(name|category_id|quantity|unit|minimum_stock|image)$/.exec(
            item.field || ''
          );
        if (!match) return [];
        const sourceIndex = sourceIndexes[Number(match[1] ?? match[2])];
        return sourceIndex === undefined
          ? []
          : [{ name: ['ingredients', sourceIndex, match[3]], errors: [item.message] }];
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

  const handleImported = () => {
    changeTab('active');
    refetch();
    setFilterRefreshKey((current) => current + 1);
  };

  const handleRefreshInventory = () => {
    refetch();
    setFilterRefreshKey((current) => current + 1);
  };

  // Same filters as the list request in useInventory: the Deleted tab can only be searched
  const handleExport = () =>
    startExport(
      selectedTab === 'deleted'
        ? { isDeleted: true, search }
        : { isDeleted: false, search, categoryId, status }
    );

  const openEditForm = (ingredient) => {
    setEditingIngredient(ingredient);
    setEditError(null);
  };

  const closeEditForm = () => {
    if (isEditing) return;
    setEditingIngredient(null);
    setEditError(null);
    editForm.resetFields();
  };

  const handleEditIngredient = async (values) => {
    if (!editingIngredient) return;
    setIsEditing(true);
    setEditError(null);
    try {
      const payload = {
        name: values.name.trim(),
        category_id: values.category_id,
        unit: values.unit.trim(),
        minimum_stock: Number(values.minimum_stock),
      };
      const image = values.image ?? null;
      if (image !== (editingIngredient.image ?? null)) {
        payload.image = image;
      }
      const result = await updateIngredient(editingIngredient.id, payload);
      setEditingIngredient(null);
      editForm.resetFields();
      refetch();
      message.success(result?.message || 'Ingredient updated');
    } catch (requestError) {
      const validFields = new Set(['name', 'category_id', 'unit', 'minimum_stock', 'image']);
      const fieldErrors = (requestError?.errors || [])
        .filter((item) => validFields.has(item.field))
        .map((item) => ({ name: item.field, errors: [item.message] }));
      if (fieldErrors.length) editForm.setFields(fieldErrors);
      setEditError(requestError?.message || 'Unable to update ingredient. Please try again.');
    } finally {
      setIsEditing(false);
    }
  };

  const confirmDelete = (ingredient) => {
    const hasStock = Number(ingredient.quantity) > 0;
    const stockDetails = hasStock
      ? `There are currently ${formatQuantity(ingredient.quantity)} ${ingredient.unit} in stock. Deleting this ingredient will set its stock to 0. `
      : '';
    modal.confirm({
      title: `Delete ${ingredient.name}?`,
      content: `${stockDetails}It will be hidden from the inventory list. You can restore it later from the Deleted tab.`,
      closable: true,
      okText: 'Delete',
      okButtonProps: { danger: true },
      cancelText: 'Cancel',
      onOk: async () => {
        setActionIngredientId(ingredient.id);
        try {
          const result = await deleteIngredient(ingredient.id);
          message.success(result?.message || 'Ingredient deleted');
          if (page > 1 && (page - 1) * limit >= meta.total - 1) setPage(page - 1);
          refetch();
        } catch (requestError) {
          message.error(requestError?.message || 'Unable to delete ingredient. Please try again.');
          throw requestError;
        } finally {
          setActionIngredientId(null);
        }
      },
    });
  };

  const handleRestoreIngredient = async (ingredient) => {
    setActionIngredientId(ingredient.id);
    try {
      const result = await restoreIngredient(ingredient.id);
      // Restoring an ingredient can also restore its deleted category.
      setCategoryRefreshKey((current) => current + 1);
      const restoreNotice = result?.message || 'Ingredient restored';
      message.success(
        `${restoreNotice}. Stock is now 0. If the parent category was deleted, it was restored too.`
      );
      if (page > 1 && (page - 1) * limit >= meta.total - 1) setPage(page - 1);
      refetch();
    } catch (requestError) {
      message.error(requestError?.message || 'Unable to restore ingredient. Please try again.');
    } finally {
      setActionIngredientId(null);
    }
  };

  const renderTable = () => {
    if (isLoading && isLoadingNewList) return <PageLoader />;
    if (error) {
      return <ErrorState title="Could not load inventory" error={error} onRetry={refetch} />;
    }
    if (selectedTab === 'deleted') {
      return (
        <DeletedIngredientsTable
          ingredients={ingredients}
          meta={meta}
          page={page}
          limit={limit}
          search={search}
          isLoading={isLoading}
          onPageChange={changePage}
          onSearch={changeSearch}
          onClearFilters={clearFilters}
          onRestore={handleRestoreIngredient}
          actionIngredientId={actionIngredientId}
        />
      );
    }
    if (meta.total === 0 && !search && !categoryId && !status && !isLoading) {
      return (
        <EmptyState
          description="Your inventory is empty."
          actionText="Add an ingredient"
          onAction={openAddForm}
        />
      );
    }
    return (
      <InventoryTable
        ingredients={ingredients}
        filterIngredients={allActiveIngredients}
        meta={meta}
        page={page}
        limit={limit}
        search={search}
        categoryId={categoryId}
        status={status}
        isLoading={isLoading}
        onPageChange={changePage}
        onSearch={changeSearch}
        onCategoryChange={changeCategory}
        onStatusChange={changeStatus}
        onClearFilters={clearFilters}
        onRefresh={handleRefreshInventory}
        categories={categories}
        onEdit={openEditForm}
        onDelete={confirmDelete}
        actionIngredientId={actionIngredientId}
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
          <Typography.Text style={{ color: 'var(--color-text-secondary)' }}>
            Manage ingredients, stock levels, and low-stock alerts.
          </Typography.Text>
        </div>
        <Space wrap className={styles.headerActions}>
          <Button icon={<ImportOutlined />} onClick={() => setIsImportOpen(true)}>
            Import
          </Button>
          <ExportButton isExporting={isExporting} onExport={handleExport} />
          <Button onClick={() => setIsStockModalOpen(true)}>Update stock</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={openAddForm}>
            Add ingredient
          </Button>
        </Space>
      </header>

      <Card className={styles.inventoryCard} styles={{ body: { padding: 0 } }}>
        <Tabs
          className={styles.tabs}
          activeKey={selectedTab}
          onChange={changeTab}
          items={[
            { key: 'active', label: 'Active' },
            { key: 'deleted', label: 'Deleted' },
          ]}
        />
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
      </Card>

      <AddIngredientsModal
        open={isAddOpen}
        onCancel={() => setIsAddOpen(false)}
        onFinish={handleAddIngredient}
        isSubmitting={isSubmitting}
        form={form}
        categories={categories}
        existingIngredients={allActiveIngredients}
        error={submitError}
        onValuesChange={handleAddValuesChange}
      />

      <ImportIngredientsModal
        open={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        onImported={handleImported}
      />

      <EditIngredientModal
        open={Boolean(editingIngredient)}
        ingredient={editingIngredient}
        categories={categories}
        form={editForm}
        error={editError}
        isSubmitting={isEditing}
        onCancel={closeEditForm}
        onFinish={handleEditIngredient}
      />

      <StockTransactionModal
        open={isStockModalOpen}
        onClose={() => setIsStockModalOpen(false)}
        onSuccess={() => setIsStockModalOpen(false)}
      />
    </main>
  );
}
