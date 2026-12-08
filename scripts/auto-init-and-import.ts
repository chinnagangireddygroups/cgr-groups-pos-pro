import fs from 'node:fs';
import path from 'node:path';
import { Pool } from 'pg';

const DATABASE_URL =
  process.env.DATABASE_URL || 'postgresql://postgres:1010@localhost:5432/cgr_pos';

const parsedUrl = new URL(DATABASE_URL);
const targetDbName = (parsedUrl.pathname.replace(/^\//, '') || 'cgr_pos').replace(
  /[^a-zA-Z0-9_]/g,
  ''
);

const adminUrl = new URL(DATABASE_URL);
adminUrl.pathname = '/postgres';

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS menu_items (
  id SERIAL PRIMARY KEY,
  sku VARCHAR(64) UNIQUE,
  name VARCHAR(160) NOT NULL,
  category VARCHAR(80),
  is_veg BOOLEAN NOT NULL DEFAULT TRUE,
  price NUMERIC(10, 2) NOT NULL DEFAULT 0,
  image_data_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS orders (
  order_id VARCHAR(64) PRIMARY KEY,
  store_code VARCHAR(32) NOT NULL DEFAULT 'CGR-HQ',
  payment_method VARCHAR(32) DEFAULT 'UPI',
  status VARCHAR(32) NOT NULL DEFAULT 'COMPLETED',
  subtotal NUMERIC(10, 2) NOT NULL,
  tax NUMERIC(10, 2) NOT NULL DEFAULT 0,
  grand_total NUMERIC(10, 2) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_items (
  id BIGSERIAL PRIMARY KEY,
  order_id VARCHAR(64) NOT NULL REFERENCES orders(order_id) ON DELETE CASCADE,
  menu_item_id INTEGER REFERENCES menu_items(id) ON DELETE SET NULL,
  item_name VARCHAR(160) NOT NULL,
  qty INTEGER NOT NULL CHECK (qty > 0),
  unit_price NUMERIC(10, 2) NOT NULL,
  line_total NUMERIC(10, 2) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_orders_store_created ON orders (store_code, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items (order_id);
`;

async function ensureDatabaseExists() {
  const adminPool = new Pool({ connectionString: adminUrl.toString() });
  try {
    const check = await adminPool.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [targetDbName]
    );
    if (check.rowCount === 0) {
      await adminPool.query(`CREATE DATABASE "${targetDbName}"`);
      console.log(`Created database "${targetDbName}".`);
    }
  } finally {
    await adminPool.end();
  }
}

async function runAutoSetup() {
  await ensureDatabaseExists();

  const pool = new Pool({ connectionString: DATABASE_URL });
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    await client.query(SCHEMA_SQL);

    const filePath = path.resolve('data/cgr_store.json');
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '');
      const store = JSON.parse(raw);

      const menuList = store.menuItems || store.menu || [];
      for (const item of menuList) {
        await client.query(
          `INSERT INTO menu_items (sku, name, category, is_veg, price, image_data_url)
           VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT (sku) DO UPDATE SET
             name = EXCLUDED.name,
             category = COALESCE(EXCLUDED.category, menu_items.category),
             is_veg = EXCLUDED.is_veg,
             price = EXCLUDED.price,
             image_data_url = COALESCE(EXCLUDED.image_data_url, menu_items.image_data_url),
             updated_at = NOW()`,
          [
            item.id || item.sku || item.name.toLowerCase().replace(/\s+/g, '-'),
            item.name,
            item.category || 'Tiffin',
            item.isVeg ?? true,
            Number(item.price || 0),
            item.imageDataUrl || null,
          ]
        );
      }

      const orders = store.orders || [];
      let importedCount = 0;
      let skippedCount = 0;

      for (const order of orders) {
        const orderId = order.invoiceNumber || order.id || order.orderId || order.syncUuid;
        const grandTotal = Number(order.grandTotal ?? order.total ?? 0);

        if (!orderId || grandTotal <= 0) {
          skippedCount++;
          continue;
        }

        const storeCode =
          order.branchCode || order.storeCode || orderId.split('-').slice(0, 2).join('-') || 'CGR-HQ';
        const tax =
          order.tax != null
            ? Number(order.tax)
            : Number(order.cgst || 0) + Number(order.sgst || 0);

        const inserted = await client.query(
          `INSERT INTO orders (order_id, store_code, payment_method, status, subtotal, tax, grand_total, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           ON CONFLICT (order_id) DO NOTHING
           RETURNING order_id`,
          [
            orderId,
            storeCode,
            order.paymentMode || order.paymentMethod || 'UPI',
            order.status || 'COMPLETED',
            Number(order.subtotal ?? grandTotal),
            tax,
            grandTotal,
            order.createdAt ? new Date(order.createdAt) : new Date(),
          ]
        );

        if (inserted.rowCount && inserted.rowCount > 0) {
          const lines = order.lines || order.items || [];
          for (const line of lines) {
            const nestedItem = line.item || line;
            const qty = Number(line.quantity ?? line.qty ?? 1);
            const unitPrice = Number(nestedItem.price ?? line.price ?? 0);
            const itemName = nestedItem.name || line.name || 'Item';

            await client.query(
              `INSERT INTO order_items (order_id, item_name, qty, unit_price, line_total)
               VALUES ($1, $2, $3, $4, $5)`,
              [orderId, itemName, qty, unitPrice, qty * unitPrice]
            );
          }
          importedCount++;
        }
      }

      console.log(
        `Sync complete: ${importedCount} new orders imported, ${skippedCount} zero-value/invalid skipped.`
      );
    } else {
      console.log('Tables ensured; data/cgr_store.json not found, skipped JSON import.');
    }

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

runAutoSetup().catch((err) => {
  console.error('Auto setup failed:', err);
  process.exit(1);
});
