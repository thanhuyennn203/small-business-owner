import AppError from '../utils/AppError.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const validateRegister = (req, res, next) => {
  const body = req.body ?? {};
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email =
    typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  const errors = [];

  if (!name || name.length > 100) {
    errors.push({
      field: 'name',
      message: 'Name is required (max 100 characters)',
    });
  }
  if (!email || email.length > 255 || !EMAIL_REGEX.test(email)) {
    errors.push({ field: 'email', message: 'Email is invalid' });
  }
  // bcrypt chỉ dùng 72 byte đầu, nên giới hạn theo byte
  if (password.length < 8 || Buffer.byteLength(password) > 72) {
    errors.push({
      field: 'password',
      message: 'Password must be 8-72 characters',
    });
  }

  if (errors.length > 0) {
    return next(new AppError('Validation failed', 400, errors));
  }

  req.body = { name, email, password };
  next();
};

export const validateLogin = (req, res, next) => {
  const body = req.body ?? {};
  const email =
    typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  const errors = [];

  if (!email) {
    errors.push({ field: 'email', message: 'Email is required' });
  }
  if (!password) {
    errors.push({ field: 'password', message: 'Password is required' });
  }

  if (errors.length > 0) {
    return next(new AppError('Validation failed', 400, errors));
  }

  req.body = { email, password };
  next();
};
