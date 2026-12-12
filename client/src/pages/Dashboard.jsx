import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, RefreshCw, RotateCw } from 'lucide-react';
import { api } from '../api.js';
import { useToast } from '../toast.jsx';
import { addMonth, addYear, monthLabel, fmtDate, fmtMoney, colorOf, DaysBadge, btnGhost } from '../ui.jsx';
import { confirmBox } from '../confirm.js';

function Stat({ label, value, tone = 'text-slate-900' }) {
  return (
    <div className="rounded-lg border border-slate-200 p-3">
      <div className="text-xs text-slate-500">{label}</div>
      <div className={`mt-0.5 text-xl font-bold ${tone}`}>{value}</div>
    </div>
  );
}

// One full-width section per product, with its own numbers and its own table
function ProductSection({ p, month, onRenew }) {
  const c = colorOf(p.color);
  const cols = ['SL', 'Company name', 'Customer', 'Mobile', 'Licence', 'Device', 'Active date', 'Renew date', 'Amount', 'Action'];

  return (
    <section className="overflow-hidden rounded-xl bg-white shadow-sm">
      <div className={`${c.head} px-5 py-3 text-white`}>
        <h2 className="text-lg font-bold">{p.name}</h2>
      </div>

      <div className="grid grid-cols-2 gap-3 p-4 lg:grid-cols-4">
        <Stat label="Total customers" value={p.total} />
        <Stat label={`Renewing in ${monthLabel(month)}`} value={p.count} />
        <Stat label="Expected amount" value={fmtMoney(p.amount)} />
        <Stat label="Overdue (all time)" value={p.overdue} tone={p.overdue ? 'text-red-600' : undefined} />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[1000px] text-left text-sm">
          <thead className={`${c.head} text-white`}>
            <tr>{cols.map((h) => <th key={h} className="px-4 py-2.5 font-semibold">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {p.customers.map((cu, i) => (
              <tr key={cu.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 text-slate-500">{i + 1}</td>
                <td className={`px-4 py-3 font-semibold ${cu.days_left < 0 ? 'bg-red-50 text-red-700' : ''}`}>{cu.company_name}</td>
                <td className="px-4 py-3">{cu.name || '-'}</td>
                <td className="px-4 py-3 whitespace-nowrap">{cu.mobile}</td>
                <td className="px-4 py-3 text-slate-600">{cu.licence_email || '-'}</td>
                <td className="px-4 py-3 text-slate-600">{cu.device || '-'}</td>
                <td className="px-4 py-3 whitespace-nowrap text-slate-600">{fmtDate(cu.active_date)}</td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <div>{fmtDate(cu.renew_date)}</div>
                  <DaysBadge days={cu.days_left} />
                </td>
                <td className="px-4 py-3 whitespace-nowrap font-medium">{fmtMoney(cu.amount)}</td>
                <td className="px-4 py-3">
                  <button onClick={() => onRenew(cu)} title="Renew for 1 more year"
                    className={`inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold ${c.soft} hover:opacity-80`}>
                    <RotateCw size={13} /> Renew
                  </button>
                </td>
              </tr>
            ))}
            {p.customers.length === 0 && (
              <tr><td colSpan={cols.length} className="px-4 py-10 text-center text-slate-400">
                No {p.name} renewals in {monthLabel(month)}
              </td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function Dashboard() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (m) => {
    setLoading(true);
    try { setData(await api('/dashboard' + (m ? `?month=${m}` : ''))); }
    catch (e) { toast.error(e.message); }
    finally { setLoading(false); }
  }, [toast]);
  useEffect(() => { load(); }, [load]);

  const renew = async (cu) => {
    if (!(await confirmBox({ title: `Renew ${cu.company_name}?`, text: `New renew date: ${fmtDate(addYear(cu.renew_date))}`, confirmText: 'Yes, renew', tone: 'success' }))) return;
    try {
      await api(`/customers/${cu.id}/renew`, { method: 'POST', body: {} });
      toast.success(`${cu.company_name} renewed until ${fmtDate(addYear(cu.renew_date))}`);
      load(data.month);
    } catch (e) { toast.error(e.message); }
  };

  if (!data) return <div className="text-slate-500">{loading ? 'Loading...' : 'Could not load dashboard'}</div>;
  const { month, products } = data;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Renewals</h1>
        <div className="flex items-center gap-2">
          <button className={btnGhost} onClick={() => load(addMonth(month, -1))} aria-label="Previous month"><ChevronLeft size={18} /></button>
          <input type="month" value={month} onChange={(e) => e.target.value && load(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold" />
          <button className={btnGhost} onClick={() => load(addMonth(month, 1))} aria-label="Next month"><ChevronRight size={18} /></button>
          <button className={btnGhost} onClick={() => load()} title="Back to this month"><RefreshCw size={16} className={loading ? 'animate-spin' : ''} /></button>
        </div>
      </div>

      {products.length === 0 && (
        <div className="rounded-xl bg-white p-10 text-center text-slate-500">No products yet. Add one from the Products page.</div>
      )}
      {products.map((p) => <ProductSection key={p.id} p={p} month={month} onRenew={renew} />)}
    </div>
  );
}
