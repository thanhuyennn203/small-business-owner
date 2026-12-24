import bcrypt from 'bcrypt';
import pool from '../config/db.js';
import AppError from '../utils/AppError.js';
import { signToken } from '../utils/jwt.js';

const SALT_ROUNDS = 10;
const LOCK_NAME = 'create_account';
// Dummy hash used when the email doesn't exist to prevent timing attacks
const DUMMY_HASH =
  '$2b$10$CwTycUXWue0Thq9StjUM0uJ8.nLq6y4h5mOa1o0V1rZ6u1m1u1u1u';

export const register = async ({ name, email, password }) => {
  // Hash the password before acquiring a connection to minimize lock duration
  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  const conn = await pool.getConnection();
  let acquired = false;

  try {
    // Acquire a named lock to serialize concurrent registration requests
    const [[lock]] = await conn.query('SELECT GET_LOCK(?, 5) AS acquired', [
      LOCK_NAME,
    ]);
    if (lock.acquired !== 1) {
      throw new AppError('Server is busy', 503);
    }

    acquired = true;

    await conn.beginTransaction();

    const [existing] = await conn.query(
      'SELECT id FROM users WHERE email = ?',
      [email],
    );
    if (existing.length > 0) {
      throw new AppError('Email already exists', 409, [
        { field: 'email', message: 'Email already exists' },
      ]);
    }

    // Assign the owner role to the first user and staff to subsequent users
    const [[{ total }]] = await conn.query(
      'SELECT COUNT(*) AS total FROM users',
    );
    const role = total === 0 ? 'owner' : 'staff';

    const [result] = await conn.query(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
      [name, email, hashedPassword, role],
    );

    await conn.commit();
    return { id: result.insertId, name, email, role };
  } catch (error) {
    await conn.rollback();

    // Handle duplicate email errors as a final safeguard using the database UNIQUE constraint
    if (error.code === 'ER_DUP_ENTRY') {
      throw new AppError('Email already exists', 409, [
        { field: 'email', message: 'Email already exists' },
      ]);
    }
    throw error;
  } finally {
    try {
      if (acquired) {
        await conn.query('SELECT RELEASE_LOCK(?)', [LOCK_NAME]);
      }
    } finally {
      conn.release();
    }
  }
};

export const login = async ({ email, password }) => {
  const [rows] = await pool.query(
    'SELECT id, name, email, password, role FROM users WHERE email = ?',
    [email],
  );

  const user = rows[0];
  const isMatch = await bcrypt.compare(
    password,
    user ? user.password : DUMMY_HASH,
  );

  if (!user || !isMatch) {
    throw new AppError('Invalid email or password', 401);
  }

  const token = signToken({ id: user.id, role: user.role });

  return {
    token,
    user: { id: user.id, name: user.name, email: user.email },
  };
};
