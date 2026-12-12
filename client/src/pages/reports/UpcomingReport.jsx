import { useState } from 'react';
import { CalendarClock, AlarmClock, AlertTriangle, Wallet, RotateCw, Ban } from 'lucide-react';
import { api } from '../../api.js';
import { useToast } from '../../toast.jsx';
import CancelModal from '../../components/CancelModal.jsx';
import { DomainCell, HostingCell, PageHead, StatCard, FilterBar, useReport, useProducts, usePaged, Pager, Panel, Empty, ProductTag } from '../../components/ReportKit.jsx';
import { FUTURE_PRESETS, fmtDate, fmtMoney, addYear, downloadCsv, DaysBadge } from '../../ui.jsx';
import { confirmBox } from '../../confirm.js';

export default function UpcomingReport() {
  const toast = useToast();
  const products = useProducts();
  const [[from, to], setRange] = useState(FUTURE_PRESETS[1].range());
  const [pid, setPid] = useState('');
  const [reload, setReload] = useState(0);
  const [cancelling, setCancelling] = useState(null);
  const { data, loading } = useReport('upcoming', { from, to, product_id: pid, __reload: reload });
  const rows = data?.rows || [];
  const s = data?.summary;
  const pg = usePaged(rows);

  const renew = async (c) => {
    if (!(await confirmBox({ title: `Renew ${c.company_name}?`, text: `New renew date: ${fmtDate(addYear(c.renew_date))}`, confirmText: 'Yes, renew', tone: 'success' }))) return;
    try {
      await api(`/customers/${c.id}/renew`, { method: 'POST', body: {} });
      toast.success(`${c.company_name} renewed until ${fmtDate(addYear(c.renew_date))}`);
      setReload((n) => n + 1);
    } catch (e) { toast.error(e.message); }
  };

  const exportCsv = () => downloadCsv(`upcoming-renewals_${from}_to_${to}.csv`,
    ['Renew date', 'Days left', 'Company', 'Customer', 'Mobile', 'Product', 'Domain', 'Hosting link', 'Licence email', 'Device', 'Sales person', 'Amount'],
    rows.map((r) => [r.renew_date, r.days_left, r.company_name, r.name, r.mobile, r.product_name, r.domain, r.hosting_link, r.licence_email, r.device, r.sales_person, r.amount]));

  const Actions = ({ c }) => (
    <div className="flex items-center gap-1.5">
      <button onClick={() => renew(c)} className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"><RotateCw size={13} /> Renew</button>
      <button onClick={() => setCancelling(c)} className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"><Ban size={13} /> Cancel</button>
    </div>
  );

  return (
    <div className="space-y-5">
      <PageHead icon={CalendarClock} tone="bg-amber-500" title="Upcoming renewals" subtitle="Customers whose renewal date falls in the selected period" />
      <FilterBar from={from} to={to} setFrom={(f) => setRange([f, to])} setTo={(t) => setRange([from, t])}
        pid={pid} setPid={setPid} products={products} presets={FUTURE_PRESETS} onExport={exportCsv} exportDisabled={!rows.length} />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={CalendarClock} label="Renewals due" value={s?.count ?? 0} hint="in selected period" tone="bg-amber-50 text-amber-600" />
        <StatCard icon={Wallet} label="Expected amount" value={fmtMoney(s?.amount)} hint="if all renew" tone="bg-indigo-50 text-indigo-600" />
        <StatCard icon={AlarmClock} label="Due within 7 days" value={s?.week ?? 0} hint="needs follow-up" tone="bg-orange-50 text-orange-600" />
        <StatCard icon={AlertTriangle} label="Overdue" value={s?.overdue ?? 0} hint="date already passed" tone="bg-red-50 text-red-600" />
      </div>

      <Panel title="Renewal list" loading={loading}>
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[1200px] text-left text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>{['SL', 'Company', 'Product', 'Mobile', 'Licence', 'Domain', 'Hosting', 'Renew date', 'Amount', 'Action'].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pg.slice.map((c, i) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 text-slate-400">{pg.start + i + 1}</td>
                  <td className={`px-4 py-3 ${c.days_left < 0 ? 'bg-red-50' : ''}`}><div className={`font-semibold ${c.days_left < 0 ? 'text-red-700' : ''}`}>{c.company_name}</div><div className="text-xs text-slate-500">{c.name}</div></td>
                  <td className="px-4 py-3"><ProductTag name={c.product_name} color={c.product_color} /></td>
                  <td className="whitespace-nowrap px-4 py-3">{c.mobile}</td>
                  <td className="px-4 py-3 text-slate-600">{c.licence_email || '-'}</td>
                  <td className="px-4 py-3"><DomainCell value={c.domain} /></td>
                  <td className="px-4 py-3"><HostingCell value={c.hosting_link} /></td>
                  <td className="whitespace-nowrap px-4 py-3"><div>{fmtDate(c.renew_date)}</div><DaysBadge days={c.days_left} /></td>
                  <td className="whitespace-nowrap px-4 py-3 font-medium">{fmtMoney(c.amount)}</td>
                  <td className="px-4 py-3"><Actions c={c} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="divide-y divide-slate-100 md:hidden">
          {pg.slice.map((c) => (
            <div key={c.id} className="space-y-2 p-4">
              <div className="flex items-start justify-between gap-2"><div><div className="font-semibold">{c.company_name}</div><div className="text-xs text-slate-500">{c.mobile}</div></div><ProductTag name={c.product_name} color={c.product_color} /></div>
              <div className="flex items-center justify-between text-sm"><span>{fmtDate(c.renew_date)} <DaysBadge days={c.days_left} /></span><b>{fmtMoney(c.amount)}</b></div>
              {(c.domain || c.hosting_link) && <div className="flex flex-wrap items-center gap-2 text-xs"><DomainCell value={c.domain} /><HostingCell value={c.hosting_link} /></div>}
              <Actions c={c} />
            </div>
          ))}
        </div>
        {!rows.length && <Empty text={loading ? 'Loading...' : 'No renewals due in this period'} />}
        <Pager {...pg} total={rows.length} />
      </Panel>

      {cancelling && <CancelModal customer={cancelling} onClose={() => setCancelling(null)} onDone={() => { setCancelling(null); setReload((n) => n + 1); }} />}
    </div>
  );
}
