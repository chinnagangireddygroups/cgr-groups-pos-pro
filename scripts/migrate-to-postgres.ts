import fs from "fs";
import path from "path";

const storePath = path.resolve("data", "cgr_store.json");
const outSqlPath = path.resolve("data", "cgr_pos_seed.sql");

if (!fs.existsSync(storePath)) {
  console.error("No data/cgr_store.json found yet. Run the POS and save at least one bill or item first.");
  process.exit(1);
}

const raw = JSON.parse(fs.readFileSync(storePath, "utf-8"));
const orders = Array.isArray(raw.orders) ? raw.orders : [];

const statements = [
  "CREATE TABLE IF NOT EXISTS pos_orders (sync_uuid TEXT PRIMARY KEY, invoice_number TEXT NOT NULL, branch_code TEXT NOT NULL, order_type TEXT NOT NULL, payment_mode TEXT NOT NULL, subtotal NUMERIC(12,2) NOT NULL, cgst NUMERIC(12,2) NOT NULL, sgst NUMERIC(12,2) NOT NULL, grand_total NUMERIC(12,2) NOT NULL, created_at TIMESTAMPTZ NOT NULL);"
];

for (const o of orders) {
  const esc = (v: unknown) => String(v ?? "").replace(/'/g, "''");
  statements.push(
    `INSERT INTO pos_orders (sync_uuid, invoice_number, branch_code, order_type, payment_mode, subtotal, cgst, sgst, grand_total, created_at) VALUES ('${esc(o.syncUuid)}', '${esc(o.invoiceNumber)}', '${esc(o.branchCode)}', '${esc(o.orderType)}', '${esc(o.paymentMode)}', ${Number(o.subtotal || 0)}, ${Number(o.cgst || 0)}, ${Number(o.sgst || 0)}, ${Number(o.grandTotal || 0)}, '${esc(o.createdAt || new Date().toISOString())}') ON CONFLICT (sync_uuid) DO NOTHING;`
  );
}

fs.writeFileSync(outSqlPath, statements.join("\n") + "\n", "utf-8");
console.log(`Generated ${outSqlPath} with ${orders.length} order record(s).`);