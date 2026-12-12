import { useState } from 'react';
import { Ban, UserX, Wallet, Undo2 } from 'lucide-react';
import { api } from '../../api.js';
import { useToast } from '../../toast.jsx';
import { DomainCell, HostingCell, PageHead, StatCard, FilterBar, useReport, useProducts, usePaged, Pager, Panel, Empty, ProductTag } from '../../components/ReportKit.jsx';
import { PAST_PRESETS, fmtDate, fmtMoney, downloadCsv } from '../../ui.jsx';
import { confirmBox } from '../../confirm.js';

export default function CancelledReport() {
  const toast = useToast();
  const products = useProducts();
  const [[from, to], setRange] = useState(PAST_PRESETS[3].range());
  const [pid, setPid] = useState('');
  const [reload, setReload] = useState(0);
  const { data, loading } = useReport('cancelled', { from, to, product_id: pid, __reload: reload });
  const rows = data?.rows || [];
  const s = data?.summary;
  const pg = usePaged(rows);

  const reactivate = async (c) => {
    if (!(await confirmBox({ title: `Reactivate ${c.company_name}?`, text: 'They will appear in renewal lists again.', confirmText: 'Yes, reactivate', tone: 'success' }))) return;
    try {
      await api(`/customers/${c.id}/reactivate`, { method: 'POST', body: {} });
      toast.success(`${c.company_name} reactivated`);
      setReload((n) => n + 1);
    } catch (e) { toast.error(e.message); }
  };

  const exportCsv = () => downloadCsv(`cancelled-report_${from}_to_${to}.csv`,
    ['Cancel date', 'Company', 'Customer', 'Mobile', 'Product', 'Domain', 'Hosting link', 'Last renew date', 'Amount', 'Reason', 'Cancelled by'],
    rows.map((r) => [r.cancelled_at, r.company_name, r.name, r.mobile, r.product_name, r.domain, r.hosting_link, r.renew_date, r.amount, r.cancel_reason, r.cancelled_by_name]));

  const Undo = ({ c }) => (
    <button onClick={() => reactivate(c)} className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"><Undo2 size={13} /> Reactivate</button>
  );

  return (
    <div className="space-y-5">
      <PageHead icon={Ban} tone="bg-red-600" title="Cancelled report" subtitle="Customers who chose not to renew" />
      <FilterBar from={from} to={to} setFrom={(f) => setRange([f, to])} setTo={(t) => setRange([from, t])}
        pid={pid} setPid={setPid} products={products} presets={PAST_PRESETS} onExport={exportCsv} exportDisabled={!rows.length} />

      <div className="grid gap-3 sm:grid-cols-2">
        <StatCard icon={UserX} label="Cancelled customers" value={s?.count ?? 0} hint="in selected period" tone="bg-red-50 text-red-600" />
        <StatCard icon={Wallet} label="Revenue at risk" value={fmtMoney(s?.amount)} hint="yearly amount lost" tone="bg-orange-50 text-orange-600" />
      </div>

      <Panel title="Cancelled customers" loading={loading}>
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[1200px] text-left text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>{['SL', 'Cancel date', 'Company', 'Product', 'Mobile', 'Domain', 'Hosting', 'Last renew date', 'Amount', 'Reason', ''].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pg.slice.map((c, i) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 text-slate-400">{pg.start + i + 1}</td>
                  <td className="whitespace-nowrap px-4 py-3 font-medium text-red-700">{fmtDate(c.cancelled_at)}</td>
                  <td className="px-4 py-3"><div className="font-semibold">{c.company_name}</div><div className="text-xs text-slate-500">{c.name}</div></td>
                  <td className="px-4 py-3"><ProductTag name={c.product_name} color={c.product_color} /></td>
                  <td className="whitespace-nowrap px-4 py-3">{c.mobile}</td>
                  <td className="px-4 py-3"><DomainCell value={c.domain} /></td>
                  <td className="px-4 py-3"><HostingCell value={c.hosting_link} /></td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">{fmtDate(c.renew_date)}</td>
                  <td className="whitespace-nowrap px-4 py-3 font-medium">{fmtMoney(c.amount)}</td>
                  <td className="max-w-[220px] px-4 py-3 text-slate-600">{c.cancel_reason || '-'}{c.cancelled_by_name && <div className="text-xs text-slate-400">by {c.cancelled_by_name}</div>}</td>
                  <td className="px-4 py-3"><Undo c={c} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="divide-y divide-slate-100 md:hidden">
          {pg.slice.map((c) => (
            <div key={c.id} className="space-y-2 p-4">
              <div className="flex items-start justify-between gap-2"><div className="font-semibold">{c.company_name}</div><ProductTag name={c.product_name} color={c.product_color} /></div>
              <div className="text-sm text-slate-600">Cancelled {fmtDate(c.cancelled_at)} · {fmtMoney(c.amount)}</div>
              {(c.domain || c.hosting_link) && <div className="flex flex-wrap items-center gap-2 text-xs"><DomainCell value={c.domain} /><HostingCell value={c.hosting_link} /></div>}
              {c.cancel_reason && <div className="text-sm text-slate-500">“{c.cancel_reason}”</div>}
              <Undo c={c} />
            </div>
          ))}
        </div>
        {!rows.length && <Empty text={loading ? 'Loading...' : 'No cancelled customers in this period'} />}
        <Pager {...pg} total={rows.length} />
      </Panel>
    </div>
  );
}
