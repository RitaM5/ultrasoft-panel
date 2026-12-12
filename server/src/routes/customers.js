import { Router } from 'express';
import { query } from '../db.js';

const router = Router();

const FIELDS = ['company_name', 'name', 'email', 'mobile', 'office_address', 'licence_email',
  'licence_password', 'device_id', 'device', 'sales_person', 'product_id', 'amount',
  'active_date', 'renew_date', 'domain', 'hosting_link'];

const DAYS_LEFT = `(c.renew_date - (now() AT TIME ZONE 'Asia/Dhaka')::date)`;

function clean(body) {
  const o = {};
  for (const k of FIELDS) {
    let v = body[k];
    if (typeof v === 'string') v = v.trim();
    o[k] = v === '' || v === undefined ? null : v;
  }
  if (o.amount === null) o.amount = 0;
  return o;
}

function validate(o) {
  // Only renew date is required (every other field is optional)
  if (!o.renew_date) return 'Renew date is required';
  const filled = FIELDS.some((k) => !['amount', 'active_date', 'renew_date'].includes(k) && o[k] !== null)
    || Number(o.amount) > 0;
  if (!filled) return 'Please fill in at least one field';
  if (isNaN(Number(o.amount))) return 'Amount must be a number';
  return null;
}

router.get('/', async (req, res, next) => {
  try {
    const { search = '', product_id, status } = req.query;
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
    const where = [];
    const params = [];
    if (search.trim()) {
      params.push(`%${search.trim()}%`);
      const i = params.length;
      where.push(`(c.company_name ILIKE $${i} OR c.name ILIKE $${i} OR c.mobile ILIKE $${i}
                   OR c.licence_email ILIKE $${i} OR c.email ILIKE $${i} OR c.domain ILIKE $${i})`);
    }
    if (['active', 'cancelled'].includes(status)) { params.push(status); where.push(`c.status = $${params.length}`); }
    if (product_id) { params.push(product_id); where.push(`c.product_id = $${params.length}`); }
    const w = where.length ? 'WHERE ' + where.join(' AND ') : '';

    const total = await query(`SELECT COUNT(*)::int AS n FROM customers c ${w}`, params);
    const { rows } = await query(
      `SELECT c.*, COALESCE(NULLIF(c.company_name,''), c.name, c.mobile, 'Customer #' || c.id) AS display_name,
              COALESCE(p.name, 'No product') AS product_name, p.color AS product_color, ${DAYS_LEFT} AS days_left
       FROM customers c LEFT JOIN products p ON p.id = c.product_id
       ${w} ORDER BY c.id DESC LIMIT ${limit} OFFSET ${(page - 1) * limit}`, params);
    res.json({ rows, total: total.rows[0].n, page, pages: Math.max(1, Math.ceil(total.rows[0].n / limit)) });
  } catch (e) { next(e); }
});

router.post('/', async (req, res, next) => {
  try {
    const o = clean(req.body);
    const err = validate(o);
    if (err) return res.status(400).json({ error: err });
    const cols = [...FIELDS, 'created_by'];
    const vals = [...FIELDS.map((k) => o[k]), req.user.id];
    const { rows } = await query(
      `INSERT INTO customers (${cols.join(',')}) VALUES (${cols.map((_, i) => '$' + (i + 1)).join(',')}) RETURNING id`,
      vals);
    res.status(201).json(rows[0]);
  } catch (e) { next(e); }
});

router.put('/:id', async (req, res, next) => {
  try {
    const o = clean(req.body);
    const err = validate(o);
    if (err) return res.status(400).json({ error: err });
    const sets = FIELDS.map((k, i) => `${k}=$${i + 1}`).join(',');
    const r = await query(`UPDATE customers SET ${sets} WHERE id=$${FIELDS.length + 1} RETURNING id`,
      [...FIELDS.map((k) => o[k]), req.params.id]);
    if (!r.rowCount) return res.status(404).json({ error: 'Customer not found' });
    res.json(r.rows[0]);
  } catch (e) { next(e); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const r = await query('DELETE FROM customers WHERE id=$1', [req.params.id]);
    if (!r.rowCount) return res.status(404).json({ error: 'Customer not found' });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

// Renew = push renew_date forward by exactly 1 year and keep a history row
router.post('/:id/renew', async (req, res, next) => {
  try {
    const cur = await query('SELECT renew_date, amount, status FROM customers WHERE id=$1', [req.params.id]);
    if (!cur.rows[0]) return res.status(404).json({ error: 'Customer not found' });
    if (cur.rows[0].status === 'cancelled') return res.status(400).json({ error: 'This customer is cancelled. Reactivate first to renew.' });
    if (!cur.rows[0].renew_date) return res.status(400).json({ error: 'This customer has no renew date. Edit the customer and set one first.' });
    const amount = req.body?.amount ?? cur.rows[0].amount;
    const { rows } = await query(
      `UPDATE customers SET renew_date = (renew_date + interval '1 year')::date WHERE id=$1 RETURNING renew_date`,
      [req.params.id]);
    await query(
      `INSERT INTO renewals (customer_id, old_renew_date, new_renew_date, amount, renewed_by)
       VALUES ($1,$2,$3,$4,$5)`,
      [req.params.id, cur.rows[0].renew_date, rows[0].renew_date, amount, req.user.id]);
    res.json({ renew_date: rows[0].renew_date });
  } catch (e) { next(e); }
});

// Cancel = customer will not renew. Kept in the database, shown in Reports > Cancelled
router.post('/:id/cancel', async (req, res, next) => {
  try {
    const reason = String(req.body?.reason || '').trim() || null;
    const date = /^\d{4}-\d{2}-\d{2}$/.test(req.body?.date || '') ? req.body.date : null;
    const r = await query(
      `UPDATE customers SET status='cancelled', cancelled_at=COALESCE($2::date,(now() AT TIME ZONE 'Asia/Dhaka')::date),
              cancel_reason=$3, cancelled_by=$4
       WHERE id=$1 AND status='active' RETURNING id`, [req.params.id, date, reason, req.user.id]);
    if (!r.rowCount) return res.status(400).json({ error: 'Customer not found or already cancelled' });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

router.post('/:id/reactivate', async (req, res, next) => {
  try {
    const r = await query(
      `UPDATE customers SET status='active', cancelled_at=NULL, cancel_reason=NULL, cancelled_by=NULL
       WHERE id=$1 AND status='cancelled' RETURNING id`, [req.params.id]);
    if (!r.rowCount) return res.status(400).json({ error: 'Customer not found or not cancelled' });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

export default router;
