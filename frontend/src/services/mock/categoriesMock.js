export const MOCK_CATEGORIES = [
  {
    id: 1,
    code: 'COF-001',
    name: 'Coffee',
    description: 'Beans and ground coffee',
    is_deleted: false,
    ingredient_count: 2,
  },
  {
    id: 3,
    code: 'DAI-003',
    name: 'Dairy',
    description: 'Milk and cream',
    is_deleted: false,
    ingredient_count: 3,
  },
  {
    id: 6,
    code: 'PAC-006',
    name: 'Packaging',
    description: 'Cups, straws and napkins',
    is_deleted: false,
    ingredient_count: 3,
  },
  {
    id: 4,
    code: 'SYR-004',
    name: 'Syrup & Sauce',
    description: 'Flavored syrups and sauces',
    is_deleted: false,
    ingredient_count: 2,
  },
  {
    id: 2,
    code: 'TEA-002',
    name: 'Tea & Powder',
    description: 'Tea leaves and drink powders',
    is_deleted: false,
    ingredient_count: 3,
  },
  {
    id: 5,
    code: 'TOP-005',
    name: 'Toppings',
    description: 'Pearls, jelly and other toppings',
    is_deleted: false,
    ingredient_count: 2,
  },
];

export async function getMockCategories({ page = 1, limit = 10 } = {}) {
  await new Promise((resolve) => setTimeout(resolve, 350));

  const total = MOCK_CATEGORIES.length;
  const startIndex = (page - 1) * limit;

  return {
    success: true,
    message: 'Success',
    data: MOCK_CATEGORIES.slice(startIndex, startIndex + limit),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}
