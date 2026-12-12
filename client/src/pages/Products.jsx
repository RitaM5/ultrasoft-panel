import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Check } from 'lucide-react';
import { api } from '../api.js';
import { useToast } from '../toast.jsx';
import Modal from '../components/Modal.jsx';
import { Field, inputCls, btnPrimary, btnGhost, colorOf, COLOR_KEYS } from '../ui.jsx';
import { confirmBox } from '../confirm.js';

function ProductForm({ product, onSaved, onClose }) {
  const toast = useToast();
  const editing = !!product;
  const [f, setF] = useState({ name: product?.name || '', color: product?.color || 'emerald', sort_order: product?.sort_order ?? '' });
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api(editing ? `/products/${product.id}` : '/products', { method: editing ? 'PUT' : 'POST', body: f });
      toast.success(editing ? 'Product updated' : 'Product added');
      onSaved();
    } catch (e) { toast.error(e.message); setBusy(false); }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Field label="Product name">
        <input className={inputCls} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="e.g. Ultrabook" autoFocus />
      </Field>
      <div>
        <span className="mb-1 block text-sm font-medium text-slate-700">Section colour</span>
        <div className="flex flex-wrap gap-2">
          {COLOR_KEYS.map((k) => (
            <button type="button" key={k} onClick={() => setF({ ...f, color: k })} aria-label={k}
              className={`grid h-9 w-9 place-items-center rounded-full text-white ${colorOf(k).head} ${f.color === k ? 'ring-2 ring-slate-900 ring-offset-2' : ''}`}>
              {f.color === k && <Check size={16} />}
            </button>
          ))}
        </div>
      </div>
      <Field label="Order on dashboard (small number shows first)">
        <input type="number" className={inputCls} value={f.sort_order} onChange={(e) => setF({ ...f, sort_order: e.target.value })} placeholder="Leave blank to put it last" />
      </Field>
      <div className="flex justify-end gap-3 pt-2">
        <button type="button" className={btnGhost} onClick={onClose}>Cancel</button>
        <button className={btnPrimary} disabled={busy}>{busy ? 'Saving...' : editing ? 'Save changes' : 'Add product'}</button>
      </div>
    </form>
  );
}

export default function Products() {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [modal, setModal] = useState(null);

  const load = useCallback(() => api('/products').then(setRows).catch((e) => toast.error(e.message)), [toast]);
  useEffect(() => { load(); }, [load]);

  const remove = async (p) => {
    if (!(await confirmBox({ title: `Delete product "${p.name}"?`, text: 'This cannot be undone.', confirmText: 'Yes, delete', tone: 'danger' }))) return;
    try { await api(`/products/${p.id}`, { method: 'DELETE' }); toast.success('Product deleted'); load(); }
    catch (e) { toast.error(e.message); }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Products</h1>
          <p className="text-sm text-slate-500">Each product gets its own section on the dashboard.</p>
        </div>
        <button className={btnPrimary} onClick={() => setModal({})}><Plus size={16} /> Add product</button>
      </div>

      <div className="divide-y divide-slate-100 rounded-xl bg-white shadow-sm">
        {rows.map((p) => (
          <div key={p.id} className="flex items-center justify-between gap-3 px-4 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className={`h-8 w-8 shrink-0 rounded-lg ${colorOf(p.color).head}`} />
              <div className="min-w-0">
                <div className="truncate font-semibold">{p.name}</div>
                <div className="text-sm text-slate-500">{p.customer_count} customer{p.customer_count === 1 ? '' : 's'} · order {p.sort_order}</div>
              </div>
            </div>
            <div className="flex gap-1">
              <button onClick={() => setModal({ product: p })} title="Edit" className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"><Pencil size={16} /></button>
              <button onClick={() => remove(p)} title="Delete" className="rounded-lg p-2 text-red-600 hover:bg-red-50"><Trash2 size={16} /></button>
            </div>
          </div>
        ))}
        {rows.length === 0 && <div className="px-4 py-10 text-center text-slate-400">No products yet</div>}
      </div>

      {modal && (
        <Modal title={modal.product ? 'Edit product' : 'Add product'} onClose={() => setModal(null)}>
          <ProductForm product={modal.product} onClose={() => setModal(null)} onSaved={() => { setModal(null); load(); }} />
        </Modal>
      )}
    </div>
  );
}
