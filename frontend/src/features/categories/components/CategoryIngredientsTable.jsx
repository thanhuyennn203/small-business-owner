import { DeleteOutlined } from '@ant-design/icons';
import { Button, Empty, Table, Tag } from 'antd';
import { STOCK_STATUS } from '../../../constants/stockStatus';
import { formatQuantity, getStockStatus } from '../../../utils/stockHelpers';

const INGREDIENT_PAGE_SIZE = 10;

const STATUS_TAG_COLORS = {
  [STOCK_STATUS.OUT_OF_STOCK]: 'error',
  [STOCK_STATUS.LOW_STOCK]: 'warning',
  [STOCK_STATUS.IN_STOCK]: 'success',
};

export function CategoryIngredientsTable({ ingredients, onDelete }) {
  const columns = [
    {
      title: 'Ingredient',
      dataIndex: 'name',
      key: 'name',
      render: (name) => <strong>{name}</strong>,
    },
    {
      title: 'Quantity',
      key: 'quantity',
      render: (_, item) => `${formatQuantity(item.quantity)} ${item.unit}`,
    },
    {
      title: 'Min. stock',
      key: 'minimum_stock',
      render: (_, item) => `${formatQuantity(item.minimum_stock)} ${item.unit}`,
    },
    {
      title: 'Status',
      key: 'status',
      render: (_, item) => {
        const stockStatus = getStockStatus(item.quantity, item.minimum_stock);
        return <Tag color={STATUS_TAG_COLORS[stockStatus.key]}>{stockStatus.label}</Tag>;
      },
    },
  ];

  // Without onDelete (the preview in the list) the table is read-only
  if (onDelete) {
    columns.push({
      title: 'Actions',
      key: 'actions',
      render: (_, item) => (
        <Button
          danger
          icon={<DeleteOutlined />}
          title={`Delete ${item.name}`}
          aria-label={`Delete ${item.name}`}
          onClick={() => onDelete(item)}
        />
      ),
    });
  }

  // The API returns every ingredient at once, so the table pages them here
  return (
    <Table
      rowKey="id"
      columns={columns}
      dataSource={ingredients}
      size={onDelete ? 'middle' : 'small'}
      locale={{ emptyText: <Empty description="No ingredients in this category yet." /> }}
      pagination={{
        pageSize: INGREDIENT_PAGE_SIZE,
        hideOnSinglePage: true,
        showTotal: (total, range) => `Showing ${range[0]}-${range[1]} of ${total} ingredients`,
      }}
    />
  );
}
