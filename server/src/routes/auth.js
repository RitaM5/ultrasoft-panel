import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { sendMail } from '../mailer.js';
import { query } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
const sha = (t) => crypto.createHash('sha256').update(t).digest('hex');
const sign = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });
const pub = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role, status: u.status });

// No public signup: admins are created by the super admin (POST /api/users)

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const { rows } = await query('SELECT * FROM users WHERE email=$1', [(email || '').toLowerCase().trim()]);
    const u = rows[0];
    if (!u || !(await bcrypt.compare(password || '', u.password_hash)))
      return res.status(401).json({ error: 'Wrong email or password' });
    // Only accounts created/approved by the super admin can login
    if (!['admin', 'super_admin'].includes(u.role))
      return res.status(403).json({ error: 'Your account has no access. Please contact the super admin.' });
    res.json({ token: sign(u.id), user: pub(u) });
  } catch (e) { next(e); }
});


// Forgot password is for the SUPER ADMIN only. Admins ask the super admin to set a new password.
// Always answers the same way, so nobody can use it to find out which emails are registered
router.post('/forgot-password', async (req, res, next) => {
  try {
    const email = (req.body.email || '').toLowerCase().trim();
    if (!email) return res.status(400).json({ error: 'Please enter your email' });
    const { rows } = await query("SELECT id,name,email FROM users WHERE email=$1 AND role='super_admin'", [email]);
    const u = rows[0];
    if (u) {
      const recent = await query(
        `SELECT 1 FROM password_resets WHERE user_id=$1 AND created_at > now() - interval '1 minute'`, [u.id]);
      if (!recent.rowCount) {
        const token = crypto.randomBytes(32).toString('hex');
        await query(
          `INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES ($1,$2, now() + interval '1 hour')`,
          [u.id, sha(token)]);
        const link = `${process.env.CLIENT_ORIGIN || 'http://localhost:5173'}/reset-password?token=${token}`;
        try {
          await sendMail({
            to: u.email,
            subject: 'Reset your Ultrasoft Panel password',
            text: `Hi ${u.name},\n\nUse this link to set a new password (valid for 1 hour):\n${link}\n\nIf you did not ask for this, ignore this email.`,
            html: `<p>Hi ${u.name},</p><p><a href="${link}">Click here to set a new password</a> (valid for 1 hour).</p><p>If you did not ask for this, ignore this email.</p>`,
          });
        } catch (mailErr) { console.error('Could not send reset email:', mailErr.message); }
      }
    }
    res.json({ ok: true });
  } catch (e) { next(e); }
});

router.post('/reset-password', async (req, res, next) => {
  try {
    const { token, password } = req.body;
    if (!token || !password) return res.status(400).json({ error: 'Token and new password are required' });
    if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });
    const { rows } = await query(
      `SELECT r.user_id FROM password_resets r JOIN users u ON u.id = r.user_id AND u.role='super_admin'
       WHERE r.token_hash=$1 AND r.used_at IS NULL AND r.expires_at > now()`,
      [sha(token)]);
    if (!rows[0]) return res.status(400).json({ error: 'This reset link is invalid or has expired' });
    await query('UPDATE users SET password_hash=$1 WHERE id=$2', [await bcrypt.hash(password, 10), rows[0].user_id]);
    await query('UPDATE password_resets SET used_at=now() WHERE user_id=$1 AND used_at IS NULL', [rows[0].user_id]);
    res.json({ ok: true });
  } catch (e) { next(e); }
});

router.get('/me', requireAuth, (req, res) => res.json({ user: pub(req.user) }));

router.put('/profile', requireAuth, async (req, res, next) => {
  try {
    if (req.user.role !== 'super_admin') return res.status(403).json({ error: 'Only the super admin can edit the profile' });
    const { name, current_password, new_password } = req.body;
    if (!name?.trim()) return res.status(400).json({ error: 'Name is required' });
    if (new_password) {
      if (new_password.length < 6) return res.status(400).json({ error: 'New password must be at least 6 characters' });
      const { rows } = await query('SELECT password_hash FROM users WHERE id=$1', [req.user.id]);
      if (!(await bcrypt.compare(current_password || '', rows[0].password_hash)))
        return res.status(400).json({ error: 'Current password is wrong' });
      await query('UPDATE users SET password_hash=$1 WHERE id=$2', [await bcrypt.hash(new_password, 10), req.user.id]);
    }
    const { rows } = await query('UPDATE users SET name=$1 WHERE id=$2 RETURNING *', [name.trim(), req.user.id]);
    res.json({ user: pub(rows[0]) });
  } catch (e) { next(e); }
});

export default router;
