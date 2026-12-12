import { Router } from 'express';
import { query } from '../db.js';

const router = Router();
export const COLORS = ['emerald', 'sky', 'amber', 'violet', 'rose', 'teal', 'indigo', 'orange'];

// Any approved admin can read and manage products
router.get('/', async (_req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT p.id, p.name, p.color, p.sort_order,
              (SELECT COUNT(*)::int FROM customers c WHERE c.product_id = p.id) AS customer_count
       FROM products p ORDER BY p.sort_order, p.id`);
    res.json(rows);
  } catch (e) { next(e); }
});

function check(b) {
  if (!b.name?.trim()) return 'Product name is required';
  if (!COLORS.includes(b.color)) return 'Please pick a colour';
  return null;
}

router.post('/', async (req, res, next) => {
  try {
    const err = check(req.body);
    if (err) return res.status(400).json({ error: err });
    const { rows } = await query(
      `INSERT INTO products (name, color, sort_order)
       VALUES ($1, $2, COALESCE($3, (SELECT COALESCE(MAX(sort_order),0)+1 FROM products)))
       RETURNING id`,
      [req.body.name.trim(), req.body.color, req.body.sort_order === '' ? null : req.body.sort_order ?? null]);
    res.status(201).json(rows[0]);
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ error: 'A product with this name already exists' });
    next(e);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const err = check(req.body);
    if (err) return res.status(400).json({ error: err });
    const r = await query(
      `UPDATE products SET name=$1, color=$2, sort_order=COALESCE($3, sort_order) WHERE id=$4 RETURNING id`,
      [req.body.name.trim(), req.body.color, req.body.sort_order === '' ? null : req.body.sort_order ?? null, req.params.id]);
    if (!r.rowCount) return res.status(404).json({ error: 'Product not found' });
    res.json(r.rows[0]);
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ error: 'A product with this name already exists' });
    next(e);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const n = await query('SELECT COUNT(*)::int AS n FROM customers WHERE product_id=$1', [req.params.id]);
    if (n.rows[0].n > 0)
      return res.status(400).json({ error: `This product has ${n.rows[0].n} customers. Move or delete them first.` });
    const r = await query('DELETE FROM products WHERE id=$1', [req.params.id]);
    if (!r.rowCount) return res.status(404).json({ error: 'Product not found' });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

export default router;
