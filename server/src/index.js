import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { requireAuth, requireAccess, requireSuper } from './middleware/auth.js';
import auth from './routes/auth.js';
import users from './routes/users.js';
import products from './routes/products.js';
import customers from './routes/customers.js';
import dashboard from './routes/dashboard.js';
import reports from './routes/reports.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { query } from './db.js';

const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json());

app.use('/api/auth', auth);                                         // login / me / password reset (no public signup)
app.use('/api/users', requireAuth, requireSuper, users);            // super admin only
app.use('/api/products', requireAuth, requireAccess, products);     // approved admins only
app.use('/api/customers', requireAuth, requireAccess, customers);
app.use('/api/dashboard', requireAuth, requireAccess, dashboard);
app.use('/api/reports', requireAuth, requireAccess, reports);

app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Server error' });
});

// Apply schema.sql on every start (all statements are IF NOT EXISTS), so new columns like
// customers.status are added automatically without running db:init
const __dirname = path.dirname(fileURLToPath(import.meta.url));
try {
  await query(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));
  console.log('Database schema is up to date');
} catch (e) {
  console.error('Schema update failed:', e.message);
}

const port = process.env.PORT || 5000;
app.listen(port, () => console.log(`API running on http://localhost:${port}`));
