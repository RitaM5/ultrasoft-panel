import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { query } from '../db.js';

// All routes here are super-admin only (guard applied in index.js)
const router = Router();

router.get('/', async (_req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT id,name,email,role,status,created_at FROM users
       ORDER BY (role='super_admin') DESC, (status='pending') DESC, created_at DESC`);
    res.json(rows);
  } catch (e) { next(e); }
});

// Super admin creates an admin account directly (already approved, can login at once)
router.post('/', async (req, res, next) => {
  try {
    const name = (req.body.name || '').trim();
    const email = (req.body.email || '').toLowerCase().trim();
    const { password } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: 'Name, email and password are required' });
    if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ error: 'Please enter a valid email' });
    if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });
    const exists = await query('SELECT 1 FROM users WHERE email=$1', [email]);
    if (exists.rowCount) return res.status(409).json({ error: 'This email is already used' });
    const { rows } = await query(
      `INSERT INTO users (name,email,password_hash,role,status) VALUES ($1,$2,$3,'admin','approved')
       RETURNING id,name,email,role,status,created_at`,
      [name, email, await bcrypt.hash(password, 10)]);
    res.status(201).json(rows[0]);
  } catch (e) { next(e); }
});

async function setAccess(req, res, next, role, status) {
  try {
    const { rows } = await query(
      `UPDATE users SET role=$1, status=$2 WHERE id=$3 AND role<>'super_admin' RETURNING id,name,email,role,status`,
      [role, status, req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'User not found' });
    res.json(rows[0]);
  } catch (e) { next(e); }
}

// Give admin access
router.patch('/:id/approve', (req, res, next) => setAccess(req, res, next, 'admin', 'approved'));
// Take access away (user can still login but sees nothing)
router.patch('/:id/reject', (req, res, next) => setAccess(req, res, next, 'user', 'rejected'));

// Super admin sets a new password for an admin who forgot theirs
router.patch('/:id/password', async (req, res, next) => {
  try {
    const { password } = req.body;
    if (!password || password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });
    const r = await query(`UPDATE users SET password_hash=$1 WHERE id=$2 AND role<>'super_admin' RETURNING id`,
      [await bcrypt.hash(password, 10), req.params.id]);
    if (!r.rowCount) return res.status(404).json({ error: 'User not found' });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const r = await query(`DELETE FROM users WHERE id=$1 AND role<>'super_admin'`, [req.params.id]);
    if (!r.rowCount) return res.status(404).json({ error: 'User not found' });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

export default router;
