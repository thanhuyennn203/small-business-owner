export const errorHandler = (err, req, res, next) => {
  // Handle malformed JSON request bodies
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Invalid JSON body',
      errors: [{ field: 'body', message: 'Invalid JSON body' }],
    });
  }

  console.error(err);

  // Handle application errors
  const statusCode = err.statusCode || 500;
  const body = {
    success: false,
    message: err.statusCode ? err.message : 'Internal server error',
  };
  if (err.errors) body.errors = err.errors;

  res.status(statusCode).json(body);
};
