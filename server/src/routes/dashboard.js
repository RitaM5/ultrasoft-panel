import { Router } from 'express';
import { query } from '../db.js';

const router = Router();

// GET /api/dashboard?month=2026-11
// Every product gets its own, independent numbers + its own list of renewals for that month
router.get('/', async (req, res, next) => {
  try {
    const t = (await query(
      `SELECT to_char(now() AT TIME ZONE 'Asia/Dhaka','YYYY-MM') AS month,
              (now() AT TIME ZONE 'Asia/Dhaka')::date AS today`)).rows[0];
    let month = req.query.month;
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month || '')) month = t.month;

    const [products, customers, totals] = await Promise.all([
      query('SELECT id,name,color FROM products ORDER BY sort_order, id'),
      query(
        `SELECT c.id, c.product_id, COALESCE(NULLIF(c.company_name,''), c.name, c.mobile, 'Customer #' || c.id) AS company_name, c.name, c.mobile, c.licence_email, c.device,
                c.active_date, c.renew_date, c.amount, (c.renew_date - $2::date) AS days_left
         FROM customers c
         WHERE c.status = 'active'
           AND c.renew_date >= ($1 || '-01')::date
           AND c.renew_date <  (($1 || '-01')::date + interval '1 month')
         ORDER BY c.renew_date, c.company_name`, [month, t.today]),
      query(
        `SELECT product_id, COUNT(*)::int AS total,
                COUNT(*) FILTER (WHERE renew_date < $1::date)::int AS overdue
         FROM customers WHERE status = 'active' GROUP BY product_id`, [t.today]),
    ]);

    const out = products.rows.map((p) => {
      const list = customers.rows.filter((c) => c.product_id === p.id);
      const tot = totals.rows.find((x) => x.product_id === p.id);
      return {
        ...p,
        total: tot?.total || 0,
        overdue: tot?.overdue || 0,
        count: list.length,
        amount: list.reduce((s, c) => s + Number(c.amount), 0),
        customers: list,
      };
    });

    res.json({ month, today: t.today, products: out });
  } catch (e) { next(e); }
});

export default router;
