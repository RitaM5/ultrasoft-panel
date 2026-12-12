import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export const inputCls =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200';
export const btnPrimary =
  'inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60';
export const btnGhost =
  'inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60';

// Tailwind needs full class names, so product colours are mapped here
export const COLOR_KEYS = ['emerald', 'sky', 'amber', 'violet', 'rose', 'teal', 'indigo', 'orange'];
export const colorMap = {
  emerald: { soft: 'bg-emerald-50 text-emerald-700', head: 'bg-emerald-600' },
  sky:     { soft: 'bg-sky-50 text-sky-700',         head: 'bg-sky-600' },
  amber:   { soft: 'bg-amber-50 text-amber-700',     head: 'bg-amber-500' },
  violet:  { soft: 'bg-violet-50 text-violet-700',   head: 'bg-violet-600' },
  rose:    { soft: 'bg-rose-50 text-rose-700',       head: 'bg-rose-600' },
  teal:    { soft: 'bg-teal-50 text-teal-700',       head: 'bg-teal-600' },
  indigo:  { soft: 'bg-indigo-50 text-indigo-700',   head: 'bg-indigo-600' },
  orange:  { soft: 'bg-orange-50 text-orange-700',   head: 'bg-orange-500' },
};
export const colorOf = (c) => colorMap[c] || colorMap.emerald;

export function Field({ label, children, className = '' }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>
      {children}
    </label>
  );
}

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const fmtMoney = (n) => `${Number(n || 0).toLocaleString('en-US')} Tk`;
export function fmtDate(s) {
  if (!s) return '-';
  const [y, m, d] = s.split('-');
  return `${d} ${MONTHS[+m - 1]} ${y}`;
}
export function monthLabel(m) {
  const [y, mm] = m.split('-');
  return `${FULL[+mm - 1]} ${y}`;
}
export function addMonth(m, n) {
  const [y, mm] = m.split('-').map(Number);
  return new Date(Date.UTC(y, mm - 1 + n, 1)).toISOString().slice(0, 7);
}
export function addYear(s) {
  if (!s) return '';
  const [y, m, d] = s.split('-');
  return `${+y + 1}-${m}-${d}`;
}
export const todayStr = () => new Date().toLocaleDateString('en-CA');

export function DaysBadge({ days }) {
  if (days === null || days === undefined) return null;
  let cls = 'bg-slate-100 text-slate-600';
  let text = `in ${days} days`;
  if (days < 0) { cls = 'bg-red-100 text-red-700'; text = `${-days} days overdue`; }
  else if (days === 0) { cls = 'bg-amber-100 text-amber-800'; text = 'Today'; }
  else if (days <= 7) { cls = 'bg-amber-100 text-amber-800'; }
  else if (days === 1) text = 'Tomorrow';
  return <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${cls}`}>{text}</span>;
}

// Password box with a show / hide eye button
export function PasswordInput({ className = '', ...props }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input {...props} type={show ? 'text' : 'password'} className={`${inputCls} pr-10 ${className}`} />
      <button type="button" onClick={() => setShow(!show)} tabIndex={-1}
        aria-label={show ? 'Hide password' : 'Show password'}
        className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-500 hover:text-slate-800">
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}

// ---- date helpers for reports ----
export const ymd = (d) => d.toLocaleDateString('en-CA');
const dayOffset = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return ymd(d); };
const monthRange = (offset) => {
  const n = new Date();
  return [ymd(new Date(n.getFullYear(), n.getMonth() + offset, 1)), ymd(new Date(n.getFullYear(), n.getMonth() + offset + 1, 0))];
};
const yearRange = (offset) => { const y = new Date().getFullYear() + offset; return [`${y}-01-01`, `${y}-12-31`]; };

export const PAST_PRESETS = [
  { label: 'This month', range: () => monthRange(0) },
  { label: 'Last month', range: () => monthRange(-1) },
  { label: 'Last 30 days', range: () => [dayOffset(-29), dayOffset(0)] },
  { label: 'This year', range: () => yearRange(0) },
  { label: 'Last year', range: () => yearRange(-1) },
];
export const FUTURE_PRESETS = [
  { label: 'Next 7 days', range: () => [dayOffset(0), dayOffset(7)] },
  { label: 'Next 30 days', range: () => [dayOffset(0), dayOffset(30)] },
  { label: 'Next 90 days', range: () => [dayOffset(0), dayOffset(90)] },
  { label: 'This month', range: () => monthRange(0) },
  { label: 'Next month', range: () => monthRange(1) },
];
export const shortMonth = (m) => { const [y, mm] = m.split('-'); return `${MONTHS[+mm - 1]} ${y.slice(2)}`; };

export function downloadCsv(filename, headers, rows) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [headers, ...rows].map((r) => r.map(esc).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
}
