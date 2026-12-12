import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import { pool, query } from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function main() {
  await query(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));
  console.log('Tables ready');

  const { rows } = await query('SELECT COUNT(*)::int AS n FROM products');
  if (rows[0].n === 0) {
    // Add or rename products later from the Products page in the panel
    await query(
      `INSERT INTO products (name, color, sort_order) VALUES
       ('Ultrabook','violet',1), ('Bookkeeper','emerald',2), ('Vypar','sky',3)`
    );
    console.log('Seeded products: Ultrabook, Bookkeeper, Vypar (manage them from the Products page)');
  }

  const { SUPER_ADMIN_NAME, SUPER_ADMIN_EMAIL, SUPER_ADMIN_PASSWORD } = process.env;
  if (SUPER_ADMIN_EMAIL && SUPER_ADMIN_PASSWORD) {
    await query(`DELETE FROM users WHERE role = 'super_admin'`);
    const hash = await bcrypt.hash(SUPER_ADMIN_PASSWORD, 10);

    await query(
      `INSERT INTO users (name,email,password_hash,role,status)
       VALUES ($1,$2,$3,'super_admin','approved')
       ON CONFLICT (email) DO UPDATE SET role='super_admin', status='approved'`,
      [SUPER_ADMIN_NAME || 'Super Admin', SUPER_ADMIN_EMAIL.toLowerCase(), hash]
    );
    console.log('Super admin ready:', SUPER_ADMIN_EMAIL);
  }
  await pool.end();
}
main().catch((e) => { console.error(e); process.exit(1); });
