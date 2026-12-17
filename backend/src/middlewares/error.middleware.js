export const errorHandler = (err, req, res, next) => {
  console.error(err);

  const statusCode = err.statusCode || 500;
  const body = {
    success: false,
    message: err.statusCode ? err.message : 'Internal server error',
  };
  if (err.errors) body.errors = err.errors;

  res.status(statusCode).json(body);
};