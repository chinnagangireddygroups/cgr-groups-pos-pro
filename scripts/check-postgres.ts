import fs from "fs";
import path from "path";

const storePath = path.resolve("data", "cgr_store.json");
const hasStore = fs.existsSync(storePath);
const dbUrl = process.env.DATABASE_URL || "";

console.log("CGR GROUPS POS — Store & Database Readiness Check");
console.log(`- Local JSON store (data/cgr_store.json): ${hasStore ? "Found" : "Will initialize on first save"}`);
console.log(`- PostgreSQL DATABASE_URL configured: ${dbUrl ? "Yes" : "No (running in local-first JSON mode)"}`);