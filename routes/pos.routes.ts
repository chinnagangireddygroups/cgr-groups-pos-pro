import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import { pool } from '../db/pool';

export const posRouter = Router();

posRouter.get('/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true });
  } catch {
    res.status(503).json({ ok: false });
  }
});

posRouter.get('/menu', async (_req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT id, sku, name, category, is_veg, price, image_data_url, is_active, updated_at
       FROM menu_items
       WHERE is_active = TRUE
       ORDER BY id ASC`
    );
    res.json({ menuItems: rows });
  } catch (err) {
    console.error('GET /api/menu failed:', err);
    res.status(500).json({ error: 'Failed to load menu items' });
  }
});

posRouter.get('/branches', async (_req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT code, name, city, assigned_manager_id AS "assignedManagerId", is_active AS "isActive"
       FROM branches
       WHERE is_active = TRUE
       ORDER BY code ASC`
    );
    res.json({ branches: rows });
  } catch (err) {
    console.error('GET /api/branches failed:', err);
    res.status(500).json({ error: 'Failed to load branches' });
  }
});

posRouter.get('/staff', async (req, res) => {
  try {
    const branchCode = String(req.query.branchCode || '').trim();
    const params: string[] = [];
    const whereClause = branchCode
      ? 'WHERE is_active = TRUE AND branch_code = $1'
      : 'WHERE is_active = TRUE';
    if (branchCode) params.push(branchCode);

    const { rows } = await pool.query(
      `SELECT id, name, role, pin, branch_code AS "branchCode", is_active AS "isActive"
       FROM staff
       ${whereClause}
       ORDER BY branch_code ASC, id ASC`,
      params
    );
    res.json({ staff: rows });
  } catch (err) {
    console.error('GET /api/staff failed:', err);
    res.status(500).json({ error: 'Failed to load staff' });
  }
});

posRouter.get('/orders', async (req, res) => {
  try {
    const branchCode = String(req.query.branchCode || req.query.store_code || '').trim();
    const params: string[] = [];
    const whereClause = branchCode ? 'WHERE o.store_code = $1' : '';
    if (branchCode) params.push(branchCode);

    const { rows } = await pool.query(
      `
      SELECT
        o.order_id AS "invoiceNumber",
        o.store_code AS "branchCode",
        o.payment_method AS "paymentMode",
        o.status,
        o.subtotal::float8 AS subtotal,
        o.tax::float8 AS tax,
        o.grand_total::float8 AS "grandTotal",
        o.created_at AS "createdAt",
        COALESCE(
          json_agg(
            json_build_object(
              'id', oi.id,
              'name', oi.item_name,
              'quantity', oi.qty,
              'price', oi.unit_price::float8,
              'lineTotal', oi.line_total::float8
            ) ORDER BY oi.id ASC
          ) FILTER (WHERE oi.id IS NOT NULL),
          '[]'
        ) AS lines
      FROM orders o
      LEFT JOIN order_items oi ON oi.order_id = o.order_id
      ${whereClause}
      GROUP BY o.order_id
      ORDER BY o.created_at DESC
    `,
      params
    );
    res.json({ orders: rows });
  } catch (err) {
    console.error('GET /api/orders failed:', err);
    res.status(500).json({ error: 'Failed to load orders' });
  }
});

posRouter.post('/orders', async (req, res) => {
  const body = req.body || {};
  const orderId =
    body.invoiceNumber || body.id || body.orderId || `CGR-${Date.now()}`;
  const storeCode = body.branchCode || body.storeCode || 'CGR-HQ';
  const paymentMethod = body.paymentMode || body.paymentMethod || 'UPI';
  const status = body.status || 'COMPLETED';
  const lines = Array.isArray(body.lines) ? body.lines : Array.isArray(body.items) ? body.items : [];

  const computedSubtotal =
    body.subtotal != null
      ? Number(body.subtotal)
      : lines.reduce((sum: number, line: any) => {
          const item = line.item || line;
          const qty = Number(line.quantity ?? line.qty ?? 1);
          const price = Number(item.price ?? line.price ?? 0);
          return sum + qty * price;
        }, 0);

  const tax =
    body.tax != null
      ? Number(body.tax)
      : Number(body.cgst || 0) + Number(body.sgst || 0);

  const grandTotal =
    body.grandTotal != null
      ? Number(body.grandTotal)
      : Number((computedSubtotal + tax - Number(body.discount || 0)).toFixed(2));

  if (!orderId || grandTotal <= 0 || lines.length === 0) {
    return res.status(400).json({ error: 'Valid orderId, positive grandTotal, and lines are required' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    await client.query(
      `INSERT INTO orders (order_id, store_code, payment_method, status, subtotal, tax, grand_total, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        orderId,
        storeCode,
        paymentMethod,
        status,
        computedSubtotal,
        tax,
        grandTotal,
        body.createdAt ? new Date(body.createdAt) : new Date(),
      ]
    );

    for (const line of lines) {
      const item = line.item || line;
      const qty = Number(line.quantity ?? line.qty ?? 1);
      const unitPrice = Number(item.price ?? line.price ?? 0);
      const itemName = item.name || line.name || 'Item';

      await client.query(
        `INSERT INTO order_items (order_id, item_name, qty, unit_price, line_total)
         VALUES ($1, $2, $3, $4, $5)`,
        [orderId, itemName, qty, unitPrice, Number((qty * unitPrice).toFixed(2))]
      );
    }

    await client.query('COMMIT');
    res.status(201).json({
      invoiceNumber: orderId,
      branchCode: storeCode,
      subtotal: computedSubtotal,
      tax,
      grandTotal,
      status,
    });
  } catch (err: any) {
    await client.query('ROLLBACK');
    if (err?.code === '23505') {
      return res.status(409).json({ error: `Order ${orderId} already exists` });
    }
    console.error('POST /api/orders failed:', err);
    res.status(500).json({ error: 'Failed to save order' });
  } finally {
    client.release();
  }
});

posRouter.post('/backup', async (_req, res) => {
  try {
    const [{ rows: menuRows }, { rows: orderRows }] = await Promise.all([
      pool.query(
        `SELECT sku AS id, name, category, is_veg AS "isVeg", price::float8 AS price, image_data_url AS "imageDataUrl"
         FROM menu_items WHERE is_active = TRUE ORDER BY id ASC`
      ),
      pool.query(`
        SELECT
          o.order_id AS "invoiceNumber",
          o.store_code AS "branchCode",
          o.payment_method AS "paymentMode",
          o.status,
          o.subtotal::float8 AS subtotal,
          o.tax::float8 AS tax,
          o.grand_total::float8 AS "grandTotal",
          o.created_at AS "createdAt",
          COALESCE(
            json_agg(
              json_build_object(
                'item', json_build_object('name', oi.item_name, 'price', oi.unit_price::float8),
                'quantity', oi.qty
              ) ORDER BY oi.id ASC
            ) FILTER (WHERE oi.id IS NOT NULL),
            '[]'
          ) AS lines
        FROM orders o
        LEFT JOIN order_items oi ON oi.order_id = o.order_id
        GROUP BY o.order_id
        ORDER BY o.created_at DESC
      `),
    ]);

    const backupPath = path.resolve('data/cgr_store.json');
    const payload = {
      brand: 'CHINNAGANGIREDDY Groups',
      updatedAt: new Date().toISOString(),
      menuItems: menuRows,
      orders: orderRows,
    };

    fs.writeFileSync(backupPath, JSON.stringify(payload, null, 2), 'utf8');
    res.json({ ok: true, backedUpOrders: orderRows.length, file: 'data/cgr_store.json' });
  } catch (err) {
    console.error('POST /api/backup failed:', err);
    res.status(500).json({ error: 'Failed to write backup JSON' });
  }
});

posRouter.get('/sync', async (_req, res) => {
  try {
    const [{ rows: branches }, { rows: staff }, { rows: menuItems }, { rows: orders }] = await Promise.all([
      pool.query(`SELECT code, name, city, assigned_manager_id AS "assignedManagerId", is_active AS "isActive" FROM branches WHERE is_active = TRUE ORDER BY code ASC`),
      pool.query(`SELECT id, name, role, pin, branch_code AS "branchCode", is_active AS "isActive" FROM staff WHERE is_active = TRUE ORDER BY id ASC`),
      pool.query(`SELECT id, sku, name, category, is_veg AS "isVeg", price::float8 AS price, image_data_url AS "imageDataUrl", is_active AS "isActive" FROM menu_items ORDER BY id ASC`),
      pool.query(`
        SELECT
          o.order_id AS "invoiceNumber",
          o.store_code AS "branchCode",
          o.payment_method AS "paymentMode",
          o.status,
          o.subtotal::float8 AS subtotal,
          o.tax::float8 AS tax,
          o.grand_total::float8 AS "grandTotal",
          o.created_at AS "createdAt",
          COALESCE(
            json_agg(
              json_build_object(
                'id', oi.id,
                'name', oi.item_name,
                'quantity', oi.qty,
                'price', oi.unit_price::float8,
                'lineTotal', oi.line_total::float8
              ) ORDER BY oi.id ASC
            ) FILTER (WHERE oi.id IS NOT NULL),
            '[]'
          ) AS lines
        FROM orders o
        LEFT JOIN order_items oi ON oi.order_id = o.order_id
        GROUP BY o.order_id
        ORDER BY o.created_at DESC
      `)
    ]);
    const adminRow = staff.find((s: any) => s.role === 'ADMIN');
res.json({ branches, staff, menuItems, orders, adminPin: adminRow?.pin || '1010', brand: 'CGR GROUPS' });
  } catch (err) {
    console.error('GET /api/sync failed:', err);
    res.status(500).json({ error: 'Failed to sync state' });
  }
});

posRouter.post('/sync', async (req, res) => {
  const { menuItems, staff } = req.body || {};
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    if (Array.isArray(menuItems)) {
      const activeSkus = menuItems.map((m: any) => String(m.sku || m.id || '')).filter(Boolean);
      if (activeSkus.length > 0) {
        await client.query(`UPDATE menu_items SET is_active = FALSE WHERE sku <> ALL($1::text[])`, [activeSkus]);
      }
      for (const m of menuItems) {
        const sku = String(m.sku || m.id || '').trim();
        if (!sku) continue;
        await client.query(
          `INSERT INTO menu_items (sku, name, category, is_veg, price, image_data_url, is_active, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, TRUE, NOW())
           ON CONFLICT (sku) DO UPDATE SET
             name = EXCLUDED.name,
             category = EXCLUDED.category,
             is_veg = EXCLUDED.is_veg,
             price = EXCLUDED.price,
             image_data_url = EXCLUDED.image_data_url,
             is_active = TRUE,
             updated_at = NOW()`,
          [
            sku,
            String(m.name || 'Item'),
            String(m.category || 'General'),
            Boolean(m.isVeg ?? m.is_veg ?? true),
            Number(m.price || 0),
            m.imageDataUrl || m.image_data_url || null
          ]
        );
      }
    }

    if (Array.isArray(staff)) {
      for (const s of staff) {
        if (!s?.id || !s?.pin) continue;
        await client.query(
          `UPDATE staff SET pin = $1, role = COALESCE($2, role), name = COALESCE($3, name) WHERE id = $4`,
          [String(s.pin), s.role || null, s.name || null, s.id]
        );
      }
    }

    await client.query('COMMIT');
    res.json({ ok: true });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('POST /api/sync failed:', err);
    res.status(500).json({ error: 'Failed to push sync state' });
  } finally {
    client.release();
  }
});