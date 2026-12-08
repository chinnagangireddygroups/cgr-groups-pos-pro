import { Pool } from 'pg';
import { DEFAULT_STORE } from '../src/data/defaultData.ts';

async function seedBranchesAndStaff() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    await client.query(`
      CREATE TABLE IF NOT EXISTS branches (
        code VARCHAR(32) PRIMARY KEY,
        name VARCHAR(160) NOT NULL,
        city VARCHAR(100) NOT NULL,
        assigned_manager_id VARCHAR(32),
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS staff (
        id VARCHAR(32) PRIMARY KEY,
        name VARCHAR(120) NOT NULL,
        role VARCHAR(32) NOT NULL,
        pin VARCHAR(16) NOT NULL,
        branch_code VARCHAR(32) NOT NULL REFERENCES branches(code),
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    for (const b of DEFAULT_STORE.branches) {
      await client.query(
        `INSERT INTO branches (code, name, city, assigned_manager_id)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (code) DO UPDATE SET
           name = EXCLUDED.name,
           city = EXCLUDED.city,
           assigned_manager_id = EXCLUDED.assigned_manager_id`,
        [b.code, b.name, b.city, b.assignedManagerId || null]
      );
    }

    for (const s of DEFAULT_STORE.staff) {
      await client.query(
        `INSERT INTO staff (id, name, role, pin, branch_code)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (id) DO UPDATE SET
           name = EXCLUDED.name,
           role = EXCLUDED.role,
           pin = EXCLUDED.pin,
           branch_code = EXCLUDED.branch_code`,
        [s.id, s.name, s.role, s.pin, s.branchCode]
      );
    }

    await client.query('COMMIT');
    console.log(`Seeded ${DEFAULT_STORE.branches.length} branches and ${DEFAULT_STORE.staff.length} staff records.`);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

seedBranchesAndStaff().catch((err) => {
  console.error('Failed to seed branches/staff:', err);
  process.exit(1);
});
