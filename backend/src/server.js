import 'dotenv/config';
import app from './app.js';
import pool from './config/db.js';

const PORT = process.env.PORT || 5000;

try {
  await pool.query('SELECT 1');
  console.log('MySQL connected');
  app.listen(PORT, () =>
    console.log(`Server running on http://localhost:${PORT}`),
  );
} catch (error) {
  console.error('Cannot connect to MySQL:', error.message);
  process.exit(1);
}
