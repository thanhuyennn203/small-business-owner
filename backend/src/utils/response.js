export const success = (res, { data = null, message = 'Success', meta, status = 200 } = {}) => {
    const body = { success: true, message, data };
    if (meta) body.meta = meta;
    return res.status(status).json(body);
};

export const paginateMeta = ({ page, limit, total }) => ({
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
});
