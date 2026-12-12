import { useCallback, useEffect, useState } from 'react';
import { Plus, Search, Pencil, Trash2, RefreshCw, Ban, Undo2 } from 'lucide-react';
import { api } from '../api.js';
import { useToast } from '../toast.jsx';
import Modal from '../components/Modal.jsx';
import CustomerForm from './CustomerForm.jsx';
import CancelModal from '../components/CancelModal.jsx';
import { DomainCell, HostingCell } from '../components/ReportKit.jsx';
import { inputCls, btnPrimary, btnGhost, colorOf, fmtDate, fmtMoney, DaysBadge } from '../ui.jsx';
import { confirmBox } from '../confirm.js';

export default function Customers() {
  const toast = useToast();
  const [products, setProducts] = useState([]);
  const [data, setData] = useState({ rows: [], total: 0, page: 1, pages: 1 });
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [pid, setPid] = useState('');
  const [status, setStatus] = useState('');
  const [cancelling, setCancelling] = useState(null);
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(null); // null | {customer?}
  const [loading, setLoading] = useState(true);

  useEffect(() => { api('/products').then(setProducts).catch((e) => toast.error(e.message)); }, []);

  // debounce search box
  useEffect(() => { const t = setTimeout(() => { setSearch(q); setPage(1); }, 350); return () => clearTimeout(t); }, [q]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ page, limit: 10, search, ...(pid ? { product_id: pid } : {}), ...(status ? { status } : {}) });
      setData(await api('/customers?' + qs));
    } catch (e) { toast.error(e.message); } finally { setLoading(false); }
  }, [page, search, pid, status, toast]);
  useEffect(() => { load(); }, [load]);

  const remove = async (c) => {
    if (!(await confirmBox({ title: `Delete ${c.display_name}?`, text: 'This cannot be undone.', confirmText: 'Yes, delete', tone: 'danger' }))) return;
    try { await api(`/customers/${c.id}`, { method: 'DELETE' }); toast.success('Customer deleted'); load(); } catch (e) { toast.error(e.message); }
  };
  const renew = async (c) => {
    if (!(await confirmBox({ title: `Renew ${c.display_name}?`, text: 'Renew date will move forward by 1 year.', confirmText: 'Yes, renew', tone: 'success' }))) return;
    try { await api(`/customers/${c.id}/renew`, { method: 'POST', body: {} }); toast.success(`${c.display_name} renewed for 1 year`); load(); } catch (e) { toast.error(e.message); }
  };

  const reactivate = async (c) => {
    if (!(await confirmBox({ title: `Reactivate ${c.display_name}?`, text: 'They will appear in renewal lists again.', confirmText: 'Yes, reactivate', tone: 'success' }))) return;
    try { await api(`/customers/${c.id}/reactivate`, { method: 'POST', body: {} }); toast.success('Customer reactivated'); load(); } catch (e) { toast.error(e.message); }
  };

  const Actions = ({ c }) => (
    <div className="flex items-center gap-1">
      {c.status === 'cancelled'
        ? <button onClick={() => reactivate(c)} title="Reactivate" className="rounded-lg p-2 text-sky-600 hover:bg-sky-50"><Undo2 size={16} /></button>
        : <>
            <button onClick={() => renew(c)} title="Renew +1 year" className="rounded-lg p-2 text-emerald-600 hover:bg-emerald-50"><RefreshCw size={16} /></button>
            <button onClick={() => setCancelling(c)} title="Cancel (will not renew)" className="rounded-lg p-2 text-orange-600 hover:bg-orange-50"><Ban size={16} /></button>
          </>}
      <button onClick={() => setModal({ customer: c })} title="Edit" className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"><Pencil size={16} /></button>
      <button onClick={() => remove(c)} title="Delete" className="rounded-lg p-2 text-red-600 hover:bg-red-50"><Trash2 size={16} /></button>
    </div>
  );
  const Tag = ({ c }) => <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${colorOf(c.product_color).soft}`}>{c.product_name}</span>;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Customers <span className="text-base font-medium text-slate-400">({data.total})</span></h1>
        <button className={btnPrimary} onClick={() => setModal({})}><Plus size={16} /> Add customer</button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className={`${inputCls} pl-9`} placeholder="Search company, name, mobile, domain, licence email" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className={`${inputCls} sm:w-48`} value={pid} onChange={(e) => { setPid(e.target.value); setPage(1); }}>
          <option value="">All products</option>
          {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select className={`${inputCls} sm:w-40`} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All status</option>
          <option value="active">Active</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {/* Desktop table */}
      <div className={`hidden overflow-x-auto rounded-xl bg-white shadow-sm md:block ${loading ? 'opacity-60' : ''}`}>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
            <tr>{['Company', 'Product', 'Mobile', 'Licence', 'Domain', 'Hosting', 'Device', 'Active', 'Renew date', 'Amount', ''].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.rows.map((c) => (
              <tr key={c.id} className="hover:bg-slate-50">
                <td className="px-4 py-3"><div className="font-semibold">{c.display_name}{c.status === 'cancelled' && <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold uppercase text-red-700">Cancelled</span>}</div><div className="text-xs text-slate-500">{c.name}</div></td>
                <td className="px-4 py-3"><Tag c={c} /></td>
                <td className="px-4 py-3">{c.mobile}</td>
                <td className="px-4 py-3 text-slate-600">{c.licence_email}</td>
                <td className="px-4 py-3"><DomainCell value={c.domain} /></td>
                <td className="px-4 py-3"><HostingCell value={c.hosting_link} /></td>
                <td className="px-4 py-3 text-slate-600">{c.device}</td>
                <td className="px-4 py-3 whitespace-nowrap text-slate-600">{fmtDate(c.active_date)}</td>
                <td className="px-4 py-3 whitespace-nowrap"><div>{fmtDate(c.renew_date)}</div><DaysBadge days={c.days_left} /></td>
                <td className="px-4 py-3 whitespace-nowrap">{fmtMoney(c.amount)}</td>
                <td className="px-4 py-3"><Actions c={c} /></td>
              </tr>
            ))}
            {!loading && data.rows.length === 0 && <tr><td colSpan={11} className="px-4 py-10 text-center text-slate-400">No customers found</td></tr>}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className={`space-y-3 md:hidden ${loading ? 'opacity-60' : ''}`}>
        {data.rows.map((c) => (
          <div key={c.id} className="rounded-xl bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0"><div className="font-semibold">{c.display_name}{c.status === 'cancelled' && <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold uppercase text-red-700">Cancelled</span>}</div><div className="text-xs text-slate-500">{c.name}</div></div>
              <Tag c={c} />
            </div>
            <div className="mt-2 grid grid-cols-2 gap-y-1 text-sm text-slate-600">
              <span>{c.mobile}</span><span className="text-right">{fmtMoney(c.amount)}</span>
              <span className="col-span-2 truncate">{c.licence_email}</span>
              {c.domain && <span className="col-span-2 truncate"><DomainCell value={c.domain} /></span>}
              {c.hosting_link && <span className="col-span-2"><HostingCell value={c.hosting_link} /></span>}
            </div>
            <div className="mt-2 flex items-center justify-between">
              <div className="text-sm">{fmtDate(c.renew_date)} <DaysBadge days={c.days_left} /></div>
              <Actions c={c} />
            </div>
          </div>
        ))}
        {!loading && data.rows.length === 0 && <div className="py-10 text-center text-slate-400">No customers found</div>}
      </div>

      <div className="flex items-center justify-between">
        <span className="text-sm text-slate-500">Page {data.page} of {data.pages}</span>
        <div className="flex gap-2">
          <button className={btnGhost} disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
          <button className={btnGhost} disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      </div>

      {cancelling && <CancelModal customer={cancelling} onClose={() => setCancelling(null)} onDone={() => { setCancelling(null); load(); }} />}

      {modal && (
        <Modal title={modal.customer ? 'Edit customer' : 'Add customer'} onClose={() => setModal(null)}>
          <CustomerForm customer={modal.customer} products={products} onClose={() => setModal(null)}
            onSaved={() => { setModal(null); load(); }} />
        </Modal>
      )}
    </div>
  );
}
