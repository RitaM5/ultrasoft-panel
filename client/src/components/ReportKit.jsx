import { useEffect, useMemo, useState } from 'react';
import { Download, CalendarDays, Package, Loader2, ExternalLink } from 'lucide-react';
import { api } from '../api.js';
import { useToast } from '../toast.jsx';
import { inputCls, btnGhost, colorOf } from '../ui.jsx';

export function PageHead({ icon: Icon, title, subtitle, tone = 'bg-indigo-600', action }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <span className={`grid h-11 w-11 place-items-center rounded-xl text-white shadow-sm ${tone}`}><Icon size={22} /></span>
        <div>
          <h1 className="text-2xl font-bold leading-tight">{title}</h1>
          <p className="text-sm text-slate-500">{subtitle}</p>
        </div>
      </div>
      {action}
    </div>
  );
}

export function StatCard({ label, value, hint, icon: Icon, tone = 'bg-indigo-50 text-indigo-600' }) {
  return (
    <div className="flex items-center gap-4 rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
      <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${tone}`}><Icon size={20} /></span>
      <div className="min-w-0">
        <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</div>
        <div className="truncate text-xl font-bold text-slate-900">{value}</div>
        {hint && <div className="text-xs text-slate-500">{hint}</div>}
      </div>
    </div>
  );
}

export function ProductTag({ name, color }) {
  return <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${colorOf(color).soft}`}>{name}</span>;
}

// Date-to-date + product filter with quick presets
export function FilterBar({ from, to, setFrom, setTo, pid, setPid, products, presets, onExport, exportDisabled, children }) {
  const active = presets.findIndex((p) => { const [f, t] = p.range(); return f === from && t === to; });
  const bad = from && to && from > to;
  return (
    <div className="space-y-3 rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto]">
        <label className="block">
          <span className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-500"><CalendarDays size={13} /> From</span>
          <input type="date" className={inputCls} value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label className="block">
          <span className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-500"><CalendarDays size={13} /> To</span>
          <input type="date" className={inputCls} value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} />
        </label>
        <label className="block">
          <span className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-500"><Package size={13} /> Product</span>
          <select className={inputCls} value={pid} onChange={(e) => setPid(e.target.value)}>
            <option value="">All products</option>
            {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>
        <div className="flex items-end">
          <button className={`${btnGhost} w-full`} onClick={onExport} disabled={exportDisabled}><Download size={16} /> Export CSV</button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {presets.map((p, i) => (
          <button key={p.label} onClick={() => { const [f, t] = p.range(); setFrom(f); setTo(t); }}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              i === active ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
            {p.label}
          </button>
        ))}
        {children}
      </div>
      {bad && <p className="text-sm font-medium text-red-600">"From" date must be before "To" date.</p>}
    </div>
  );
}

// Loads /reports/<path> whenever the filters change
export function useReport(path, params) {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const key = JSON.stringify(params);
  useEffect(() => {
    if (!params.from || !params.to || params.from > params.to) return;
    let off = false;
    setLoading(true);
    const qs = new URLSearchParams(Object.fromEntries(Object.entries(params).filter(([, v]) => v)));
    api(`/reports/${path}?${qs}`)
      .then((d) => !off && setData(d))
      .catch((e) => !off && toast.error(e.message))
      .finally(() => !off && setLoading(false));
    return () => { off = true; };
  }, [path, key, params.__reload]); // eslint-disable-line
  return { data, loading };
}

export function useProducts() {
  const [products, setProducts] = useState([]);
  useEffect(() => { api('/products').then(setProducts).catch(() => {}); }, []);
  return products;
}

export function usePaged(rows, size = 15) {
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [rows]);
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const slice = useMemo(() => rows.slice((page - 1) * size, page * size), [rows, page, size]);
  return { slice, page, pages, setPage, start: (page - 1) * size };
}

export function Pager({ page, pages, setPage, total }) {
  if (total === 0) return null;
  return (
    <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3">
      <span className="text-sm text-slate-500">{total} records · Page {page} of {pages}</span>
      <div className="flex gap-2">
        <button className={btnGhost} disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
        <button className={btnGhost} disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
      </div>
    </div>
  );
}

export function Panel({ title, right, children, loading, className = '' }) {
  return (
    <section className={`overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-100 ${className}`}>
      {(title || right) && (
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
          <h2 className="flex items-center gap-2 font-semibold">{title} {loading && <Loader2 size={14} className="animate-spin text-slate-400" />}</h2>
          {right}
        </div>
      )}
      {children}
    </section>
  );
}

export const Empty = ({ text }) => <div className="px-4 py-12 text-center text-sm text-slate-400">{text}</div>;

const href = (u) => (/^https?:\/\//i.test(u) ? u : `https://${u}`);

// Domain / hosting link shown as clickable links everywhere (customers list + reports)
export function DomainCell({ value }) {
  if (!value) return <span className="text-slate-400">-</span>;
  return <a href={href(value)} target="_blank" rel="noreferrer" className="font-medium text-indigo-600 hover:underline">{value}</a>;
}
export function HostingCell({ value }) {
  if (!value) return <span className="text-slate-400">-</span>;
  return (
    <a href={href(value)} target="_blank" rel="noreferrer" title={value}
      className="inline-flex max-w-[180px] items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-700">
      <span className="truncate">{value.replace(/^https?:\/\//i, '')}</span><ExternalLink size={12} className="shrink-0" />
    </a>
  );
}
