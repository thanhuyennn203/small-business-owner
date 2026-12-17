const MOCK_CATEGORIES = [
  { id: 12, name: 'Coffee' },
  { id: 2, name: 'Dairy' },
  { id: 3, name: 'Tea & Powder' },
  { id: 4, name: 'Syrup & Sweeteners' },
  { id: 5, name: 'Packaging' },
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
