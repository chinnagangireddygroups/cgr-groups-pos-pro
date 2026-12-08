import { Pool } from 'pg';

export const pool = new Pool({
  connectionString:
    process.env.DATABASE_URL || 'postgresql://postgres:1010@localhost:5432/cgr_pos',
});

pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL pool error:', err);
});
