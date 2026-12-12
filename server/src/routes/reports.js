import { Router } from 'express';
import { query } from '../db.js';

const router = Router();
const TODAY = `(now() AT TIME ZONE 'Asia/Dhaka')::date`;
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && !isNaN(Date.parse(s));

// Shared parsing: ?from=YYYY-MM-DD&to=YYYY-MM-DD&product_id=
function parseRange(req, res) {
  const { from, to, product_id } = req.query;
  if (!isDate(from) || !isDate(to)) { res.status(400).json({ error: 'Please select a valid from and to date' }); return null; }
  if (from > to) { res.status(400).json({ error: '"From" date cannot be after "To" date' }); return null; }
  return { from, to, pid: product_id ? parseInt(product_id) || null : null };
}

const NAME = `COALESCE(NULLIF(c.company_name,''), c.name, c.mobile, 'Customer #' || c.id)`;
const sum = (rows, f = (r) => Number(r.amount)) => rows.reduce((s, r) => s + f(r), 0);

// SALES = new customers (sold on active date) + yearly renewals (on the day they were renewed)
router.get('/sales', async (req, res, next) => {
  try {
    const r = parseRange(req, res); if (!r) return;
    const type = ['new', 'renewal'].includes(req.query.type) ? req.query.type : null;
    const params = [r.from, r.to];
    let extra = '';
    if (r.pid) { params.push(r.pid); extra += ` AND s.product_id = $${params.length}`; }
    if (type) { params.push(type); extra += ` AND s.type = $${params.length}`; }

    const { rows } = await query(
      `WITH s AS (
         SELECT c.id AS customer_id, c.product_id, 'new'::text AS type,
                COALESCE(c.active_date, (c.created_at AT TIME ZONE 'Asia/Dhaka')::date) AS sale_date,
                c.amount
         FROM customers c
         UNION ALL
         SELECT r.customer_id, c.product_id, 'renewal'::text,
                (r.renewed_at AT TIME ZONE 'Asia/Dhaka')::date, r.amount
         FROM renewals r JOIN customers c ON c.id = r.customer_id
       )
       SELECT s.customer_id, s.type, s.sale_date, s.amount, s.product_id,
              ${NAME} AS company_name, c.name, c.mobile, c.status, c.domain, c.hosting_link,
              COALESCE(p.name, 'No product') AS product_name, p.color AS product_color
       FROM s JOIN customers c ON c.id = s.customer_id
              LEFT JOIN products p ON p.id = s.product_id
       WHERE s.sale_date BETWEEN $1::date AND $2::date ${extra}
       ORDER BY s.sale_date DESC, c.id`, params);

    const months = {}, prods = {};
    for (const x of rows) {
      const m = x.sale_date.slice(0, 7);
      months[m] ??= { month: m, new: 0, renewal: 0, new_count: 0, renewal_count: 0 };
      months[m][x.type] += Number(x.amount);
      months[m][x.type + '_count'] += 1;
      prods[x.product_id] ??= { id: x.product_id, name: x.product_name, color: x.product_color, count: 0, amount: 0 };
      prods[x.product_id].count += 1;
      prods[x.product_id].amount += Number(x.amount);
    }
    const nw = rows.filter((x) => x.type === 'new'), rn = rows.filter((x) => x.type === 'renewal');
    res.json({
      rows,
      summary: { total: sum(rows), count: rows.length, new_amount: sum(nw), new_count: nw.length,
                 renewal_amount: sum(rn), renewal_count: rn.length },
      months: Object.values(months).sort((a, b) => a.month.localeCompare(b.month)),
      products: Object.values(prods).sort((a, b) => b.amount - a.amount),
    });
  } catch (e) { next(e); }
});

// UPCOMING = active customers whose renew date falls inside the range (past dates = overdue)
router.get('/upcoming', async (req, res, next) => {
  try {
    const r = parseRange(req, res); if (!r) return;
    const params = [r.from, r.to];
    let extra = '';
    if (r.pid) { params.push(r.pid); extra = ` AND c.product_id = $3`; }
    const { rows } = await query(
      `SELECT c.id, ${NAME} AS company_name, c.name, c.mobile, c.licence_email, c.device, c.sales_person,
              c.domain, c.hosting_link, c.active_date, c.renew_date, c.amount, (c.renew_date - ${TODAY}) AS days_left,
              COALESCE(p.name, 'No product') AS product_name, p.color AS product_color
       FROM customers c LEFT JOIN products p ON p.id = c.product_id
       WHERE c.status = 'active' AND c.renew_date BETWEEN $1::date AND $2::date ${extra}
       ORDER BY c.renew_date, c.company_name`, params);
    res.json({
      rows,
      summary: {
        count: rows.length, amount: sum(rows),
        overdue: rows.filter((x) => x.days_left < 0).length,
        week: rows.filter((x) => x.days_left >= 0 && x.days_left <= 7).length,
      },
    });
  } catch (e) { next(e); }
});

// CANCELLED = customers manually cancelled inside the range
router.get('/cancelled', async (req, res, next) => {
  try {
    const r = parseRange(req, res); if (!r) return;
    const params = [r.from, r.to];
    let extra = '';
    if (r.pid) { params.push(r.pid); extra = ` AND c.product_id = $3`; }
    const { rows } = await query(
      `SELECT c.id, ${NAME} AS company_name, c.name, c.mobile, c.licence_email, c.domain, c.hosting_link, c.renew_date, c.amount,
              c.cancelled_at, c.cancel_reason, u.name AS cancelled_by_name,
              COALESCE(p.name, 'No product') AS product_name, p.color AS product_color
       FROM customers c LEFT JOIN products p ON p.id = c.product_id
            LEFT JOIN users u ON u.id = c.cancelled_by
       WHERE c.status = 'cancelled' AND c.cancelled_at BETWEEN $1::date AND $2::date ${extra}
       ORDER BY c.cancelled_at DESC, c.company_name`, params);
    res.json({ rows, summary: { count: rows.length, amount: sum(rows) } });
  } catch (e) { next(e); }
});

export default router;
