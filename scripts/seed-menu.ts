import { Pool } from 'pg';
import { DEFAULT_STORE } from '../src/data/defaultData.ts';

async function seedMenu() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    for (const item of DEFAULT_STORE.menuItems) {
      await pool.query(
        `INSERT INTO menu_items (sku, name, category, is_veg, price, image_data_url)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (sku) DO UPDATE SET
           name = EXCLUDED.name,
           category = EXCLUDED.category,
           is_veg = EXCLUDED.is_veg,
           price = EXCLUDED.price,
           updated_at = NOW()`,
        [item.id, item.name, item.category, item.isVeg, item.price, (item as any).imageDataUrl || null]
      );
    }
    console.log(`Seeded ${DEFAULT_STORE.menuItems.length} menu items.`);
  } finally {
    await pool.end();
  }
}

seedMenu().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
