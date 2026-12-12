// Emergency password reset from the server machine (e.g. super admin forgot password and has no email set up)
//   npm run reset-password -- you@example.com NewPassword123
import bcrypt from 'bcryptjs';
import { pool, query } from './db.js';

const [email, password] = process.argv.slice(2);
if (!email || !password) {
  console.log('Usage: npm run reset-password -- <email> <new-password>');
  process.exit(1);
}
if (password.length < 6) {
  console.log('Password must be at least 6 characters');
  process.exit(1);
}

const hash = await bcrypt.hash(password, 10);
const r = await query('UPDATE users SET password_hash=$1 WHERE email=$2 RETURNING email, role',
  [hash, email.toLowerCase()]);
console.log(r.rowCount ? `Password updated for ${r.rows[0].email} (${r.rows[0].role})` : 'No user found with that email');
await pool.end();
