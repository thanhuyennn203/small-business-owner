const MOCK_CATEGORIES = [
 {
    id: 1,
    name: 'Coffee',
    description: 'Whole beans and ground coffee used for espresso and brewed drinks',
    image: null,
    ingredient_count: 3,
    created_at: '2026-12-01T02:00:00.000Z',
  },
  {
    id: 2,
    name: 'Dairy',
    description: 'Fresh milk, cream and other dairy products',
    image: null,
    ingredient_count: 3,
    created_at: '2026-12-01T02:00:00.000Z',
  },
  {
    id: 3,
    name: 'Tea & Powder',
    description: 'Tea leaves and flavored powders such as matcha and cocoa',
    image: null,
    ingredient_count: 3,
    created_at: '2026-12-01T02:00:00.000Z',
  },
  {
    id: 4,
    name: 'Syrup & Sweeteners',
    description: 'Flavored syrups, sugar and other sweeteners',
    image: null,
    ingredient_count: 3,
    created_at: '2026-12-02T02:00:00.000Z',
  },
  {
    id: 5,
    name: 'Packaging',
    description: 'Cups, lids, straws and other take-away supplies',
    image: null,
    ingredient_count: 2,
    created_at: '2026-12-02T02:00:00.000Z',
  },
  {
    id: 6,
    name: 'Seasonal',
    description: null,
    image: null,
    ingredient_count: 0,
    created_at: '2026-12-15T02:00:00.000Z',
  },
];

export async function getMockCategories({ page = 1, limit = 10 } = {}) {
  await new Promise((resolve) => setTimeout(resolve, 350));

  const total = MOCK_CATEGORIES.length;
  const startIndex = (page - 1) * limit;
  const paginatedItems = MOCK_CATEGORIES.slice(startIndex, startIndex + limit);

  return {
    success: true,
    message: 'Success',
    data: paginatedItems,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}
