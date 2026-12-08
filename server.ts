import fs from "fs";
import path from "path";
import express from "express";
import { Pool } from "pg";

const envPath = path.resolve(process.cwd(), ".env");
if (fs.existsSync(envPath)) {
for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
if (m) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
}
}

const app = express();
const PORT = Number(process.env.PORT || 4000);
const pool = new Pool({
host: process.env.PGHOST || "127.0.0.1",
port: Number(process.env.PGPORT || 5432),
database: process.env.PGDATABASE || "cgr_pos",
user: process.env.PGUSER || "postgres",
password: process.env.PGPASSWORD || ""
});

app.use((req, res, next) => {
res.header("Access-Control-Allow-Origin", "*");
res.header("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS");
res.header("Access-Control-Allow-Headers", "Content-Type, Authorization");
if (req.method === "OPTIONS") return res.sendStatus(200);
next();
});
app.use(express.json({ limit: "10mb" }));

async function safeQuery(sql: string, params: any[] = []) {
try {
return await pool.query(sql, params);
} catch {
return { rows: [] as any[] };
}
}

app.get("/api/health", async (_req, res) => {
try {
await pool.query("SELECT 1");
res.json({ ok: true, db: process.env.PGDATABASE || "cgr_pos" });
} catch (e: any) {
res.status(500).json({ ok: false, error: e.message });
}
});

app.get("/api/sync", async (_req, res) => {
try {
const [branchesRes, menuRes, staffRes, ordersRes, itemsRes] = await Promise.all([
  safeQuery("SELECT * FROM public.branches"),
  safeQuery("SELECT * FROM public.menu_items"),
  safeQuery("SELECT * FROM public.staff ORDER BY id ASC"),
  safeQuery("SELECT * FROM public.orders"),
  safeQuery("SELECT * FROM public.order_items")
]);

const adminRow = staffRes.rows.find((r: any) => String(r.role).toUpperCase() === "ADMIN");
const itemsByOrder = new Map<string, any[]>();
for (const it of itemsRes.rows) {
  const key = String(it.order_id ?? it.orderId ?? "");
  if (!itemsByOrder.has(key)) itemsByOrder.set(key, []);
  itemsByOrder.get(key)!.push({
    id: it.id,
    itemId: it.item_id ?? it.itemId ?? it.id,
    name: it.name ?? it.item_name ?? "Item",
    price: Number(it.price ?? it.unit_price ?? 0),
    qty: Number(it.qty ?? it.quantity ?? 1)
  });
}

const orders = ordersRes.rows.map((o: any, idx: number) => {
  const inv = o.order_id ?? o.invoiceNumber ?? o.invoice_number ?? o.invoice ?? o.id ?? `INV-${idx + 1}`;
  const tot = Number(o.grandTotal ?? o.grand_total ?? o.total ?? o.amount ?? 0);
  const sub = Number(o.subtotal ?? o.sub_total ?? tot);
  const gstVal = Number(o.gst ?? o.tax ?? Math.max(0, +(tot - sub).toFixed(2)));
  const br = String(o.store_code ?? o.branchId ?? o.branch_id ?? o.branch ?? "CGR-TPT");
  const pay = String(o.payment_method ?? o.paymentMode ?? o.payment_mode ?? o.payment ?? "CASH");
  return {
    ...o,
    id: String(o.order_id ?? o.id ?? idx + 1),
    invoiceNumber: String(inv),
    invoice_number: String(inv),
    branchId: br,
    branch_id: br,
    orderType: String(o.orderType ?? o.order_type ?? o.type ?? "DINE_IN"),
    customerName: String(o.customerName ?? o.customer_name ?? "Walk-in"),
    paymentMode: pay,
    payment_mode: pay,
    subtotal: sub,
    gst: gstVal,
    grandTotal: tot,
    grand_total: tot,
    createdAt: o.createdAt ?? o.created_at ?? new Date().toISOString(),
    items: itemsByOrder.get(String(o.order_id ?? o.id)) || []
  };
});

res.json({
  brand: "CGR GROUPS",
  adminPin: adminRow?.pin ? String(adminRow.pin) : "1010",
  branches: branchesRes.rows,
  menuItems: menuRes.rows,
  staff: staffRes.rows,
  orders
});
} catch (e: any) {
res.status(500).json({ error: e.message });
}
});

app.post("/api/sync", async (req, res) => {
try {
const body = req.body || {};
if (Array.isArray(body.staff)) {
  for (const s of body.staff) {
    await safeQuery(
      `INSERT INTO public.staff (id, name, role, pin) VALUES ($1, $2, $3, $4)
       ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, role = EXCLUDED.role, pin = EXCLUDED.pin`,
      [s.id, s.name, s.role, String(s.pin)]
    );
  }
}
if (Array.isArray(body.orders)) {
  for (const o of body.orders) {
    await safeQuery(
      `INSERT INTO public.orders (order_id, store_code, payment_method, status, subtotal, tax, grand_total, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (order_id) DO NOTHING`,
      [
        o.order_id ?? o.invoiceNumber ?? o.id,
        o.store_code ?? o.branchId ?? o.branch_id ?? "CGR-TPT",
        o.payment_method ?? o.paymentMode ?? o.payment_mode ?? "CASH",
        o.status ?? "COMPLETED",
        Number(o.subtotal ?? o.grandTotal ?? o.grand_total ?? 0),
        Number(o.tax ?? o.gst ?? 0),
        Number(o.grandTotal ?? o.grand_total ?? 0),
        o.createdAt ?? o.created_at ?? new Date().toISOString()
      ]
    );
  }
}
res.json({ ok: true });
} catch (e: any) {
res.status(500).json({ error: e.message });
}
});

app.post("/api/orders", async (req, res) => {
try {
const o = req.body || {};
await safeQuery(
  `INSERT INTO public.orders (order_id, store_code, payment_method, status, subtotal, tax, grand_total, created_at)
   VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
   ON CONFLICT (order_id) DO NOTHING`,
  [
    o.order_id ?? o.invoiceNumber ?? o.id,
    o.store_code ?? o.branchId ?? o.branch_id ?? "CGR-TPT",
    o.payment_method ?? o.paymentMode ?? o.payment_mode ?? "CASH",
    o.status ?? "COMPLETED",
    Number(o.subtotal ?? o.grandTotal ?? o.grand_total ?? 0),
    Number(o.tax ?? o.gst ?? 0),
    Number(o.grandTotal ?? o.grand_total ?? 0),
    o.createdAt ?? o.created_at ?? new Date().toISOString()
  ]
);
res.json({ ok: true });
} catch (e: any) {
res.status(500).json({ error: e.message });
}
});

const distDir = path.resolve(process.cwd(), "dist");
if (fs.existsSync(distDir)) {
app.use(express.static(distDir));
app.get("*", (req, res, next) => {
if (req.path.startsWith("/api")) return next();
res.sendFile(path.join(distDir, "index.html"));
});
}

app.listen(PORT, "0.0.0.0", () => {
console.log("CGR POS server listening on 0.0.0.0:" + PORT);
});