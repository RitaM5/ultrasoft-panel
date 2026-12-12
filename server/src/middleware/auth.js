import jwt from 'jsonwebtoken';
import { query } from '../db.js';

// Loads the user fresh from DB on every request, so approve/revoke takes effect immediately
export async function requireAuth(req, res, next) {
  try {
    const h = req.headers.authorization || '';
    const token = h.startsWith('Bearer ') ? h.slice(7) : null;
    if (!token) return res.status(401).json({ error: 'Please login' });
    const { id } = jwt.verify(token, process.env.JWT_SECRET);
    const { rows } = await query(
      'SELECT id,name,email,role,status,created_at FROM users WHERE id=$1', [id]);
    if (!rows[0]) return res.status(401).json({ error: 'User not found' });
    req.user = rows[0];
    next();
  } catch {
    res.status(401).json({ error: 'Session expired, please login again' });
  }
}

// Panel access = approved admin or super admin
export function requireAccess(req, res, next) {
  if (['admin', 'super_admin'].includes(req.user.role)) return next();
  res.status(403).json({ error: 'Admin access not granted yet', code: 'NO_ACCESS' });
}

export function requireSuper(req, res, next) {
  if (req.user.role === 'super_admin') return next();
  res.status(403).json({ error: 'Super admin only' });
}
