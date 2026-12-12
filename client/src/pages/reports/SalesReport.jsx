import { useState } from 'react';
import { TrendingUp, UserPlus, RotateCw, Receipt, BarChart3 } from 'lucide-react';
import { DomainCell, HostingCell, PageHead, StatCard, FilterBar, useReport, useProducts, usePaged, Pager, Panel, Empty, ProductTag } from '../../components/ReportKit.jsx';
import { PAST_PRESETS, fmtDate, fmtMoney, shortMonth, downloadCsv, colorOf } from '../../ui.jsx';

const TYPES = [['', 'All'], ['new', 'New sale'], ['renewal', 'Renewal']];
const TypeBadge = ({ t }) => t === 'new'
  ? <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700"><UserPlus size={12} /> New sale</span>
  : <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700"><RotateCw size={12} /> Renewal</span>;

function MonthlyChart({ months }) {
  const max = Math.max(1, ...months.map((m) => m.new + m.renewal));
  return (
    <div className="p-4">
      <div className="mb-3 flex gap-4 text-xs font-medium text-slate-600">
        <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-indigo-500" /> New sale</span>
        <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-emerald-500" /> Renewal</span>
      </div>
      <div className="overflow-x-auto">
        <div className="flex h-56 items-end gap-3" style={{ minWidth: months.length * 64 }}>
          {months.map((m) => (
            <div key={m.month} className="group flex h-full min-w-[52px] flex-1 flex-col justify-end">
              <div className="mb-1 text-center text-[11px] font-semibold text-slate-600">{(m.new + m.renewal).toLocaleString('en-US')}</div>
              <div className="flex flex-col justify-end overflow-hidden rounded-t-md" style={{ height: `${((m.new + m.renewal) / max) * 85}%` }}
                title={`${shortMonth(m.month)}\nNew: ${fmtMoney(m.new)} (${m.new_count})\nRenewal: ${fmtMoney(m.renewal)} (${m.renewal_count})`}>
                <div className="bg-emerald-500 transition group-hover:bg-emerald-400" style={{ flex: m.renewal }} />
                <div className="bg-indigo-500 transition group-hover:bg-indigo-400" style={{ flex: m.new }} />
              </div>
              <div className="mt-1.5 text-center text-xs text-slate-500">{shortMonth(m.month)}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function SalesReport() {
  const products = useProducts();
  const [[from, to], setRange] = useState(PAST_PRESETS[3].range());
  const [pid, setPid] = useState('');
  const [type, setType] = useState('');
  const { data, loading } = useReport('sales', { from, to, product_id: pid, type });
  const rows = data?.rows || [];
  const s = data?.summary;
  const pg = usePaged(rows);

  const exportCsv = () => downloadCsv(`sales-report_${from}_to_${to}.csv`,
    ['Date', 'Type', 'Company', 'Customer', 'Mobile', 'Product', 'Domain', 'Hosting link', 'Amount'],
    rows.map((r) => [r.sale_date, r.type === 'new' ? 'New sale' : 'Renewal', r.company_name, r.name, r.mobile, r.product_name, r.domain, r.hosting_link, r.amount]));

  return (
    <div className="space-y-5">
      <PageHead icon={TrendingUp} tone="bg-indigo-600" title="Sale / Renewal report" subtitle="New sales and yearly renewals with total revenue" />
      <FilterBar from={from} to={to} setFrom={(f) => setRange([f, to])} setTo={(t) => setRange([from, t])}
        pid={pid} setPid={setPid} products={products} presets={PAST_PRESETS} onExport={exportCsv} exportDisabled={!rows.length}>
        <div className="ml-auto inline-flex rounded-lg bg-slate-100 p-0.5">
          {TYPES.map(([v, l]) => (
            <button key={v} onClick={() => setType(v)}
              className={`rounded-md px-3 py-1 text-xs font-semibold transition ${type === v ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>{l}</button>
          ))}
        </div>
      </FilterBar>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={TrendingUp} label="Total sales" value={fmtMoney(s?.total)} hint={`${s?.count || 0} transactions`} tone="bg-indigo-50 text-indigo-600" />
        <StatCard icon={UserPlus} label="New sales" value={fmtMoney(s?.new_amount)} hint={`${s?.new_count || 0} new customers`} tone="bg-sky-50 text-sky-600" />
        <StatCard icon={RotateCw} label="Renewals" value={fmtMoney(s?.renewal_amount)} hint={`${s?.renewal_count || 0} renewed`} tone="bg-emerald-50 text-emerald-600" />
        <StatCard icon={Receipt} label="Average sale" value={fmtMoney(s?.count ? Math.round(s.total / s.count) : 0)} hint="per transaction" tone="bg-amber-50 text-amber-600" />
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <Panel title={<><BarChart3 size={18} className="text-slate-400" /> Monthly sales</>} loading={loading} className="xl:col-span-2">
          {data?.months.length ? <MonthlyChart months={data.months} /> : <Empty text="No sales in this period" />}
        </Panel>
        <Panel title="By product" loading={loading}>
          <div className="space-y-4 p-4">
            {(data?.products || []).map((p) => (
              <div key={p.id}>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <ProductTag name={p.name} color={p.color} />
                  <span className="font-semibold">{fmtMoney(p.amount)} <span className="font-normal text-slate-400">· {p.count}</span></span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div className={`h-full rounded-full ${colorOf(p.color).head}`} style={{ width: `${(p.amount / (s?.total || 1)) * 100}%` }} />
                </div>
              </div>
            ))}
            {!data?.products.length && <Empty text="No data" />}
          </div>
        </Panel>
      </div>

      <Panel title="All transactions" loading={loading}>
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>{['SL', 'Date', 'Type', 'Company', 'Product', 'Mobile', 'Domain', 'Hosting', 'Amount'].map((h, i) => <th key={h} className={`px-4 py-3 font-semibold ${i === 8 ? 'text-right' : ''}`}>{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pg.slice.map((r, i) => (
                <tr key={`${r.type}-${r.customer_id}-${r.sale_date}-${i}`} className="hover:bg-slate-50">
                  <td className="px-4 py-3 text-slate-400">{pg.start + i + 1}</td>
                  <td className="whitespace-nowrap px-4 py-3">{fmtDate(r.sale_date)}</td>
                  <td className="px-4 py-3"><TypeBadge t={r.type} /></td>
                  <td className="px-4 py-3"><div className="font-semibold">{r.company_name}</div><div className="text-xs text-slate-500">{r.name}</div></td>
                  <td className="px-4 py-3"><ProductTag name={r.product_name} color={r.product_color} /></td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">{r.mobile}</td>
                  <td className="px-4 py-3"><DomainCell value={r.domain} /></td>
                  <td className="px-4 py-3"><HostingCell value={r.hosting_link} /></td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-semibold">{fmtMoney(r.amount)}</td>
                </tr>
              ))}
            </tbody>
            {rows.length > 0 && (
              <tfoot><tr className="border-t-2 border-slate-200 bg-slate-50 font-bold">
                <td colSpan={8} className="px-4 py-3 text-right">Total ({rows.length})</td>
                <td className="whitespace-nowrap px-4 py-3 text-right text-indigo-700">{fmtMoney(s.total)}</td>
              </tr></tfoot>
            )}
          </table>
        </div>
        <div className="divide-y divide-slate-100 md:hidden">
          {pg.slice.map((r, i) => (
            <div key={i} className="space-y-1.5 p-4">
              <div className="flex items-start justify-between gap-2"><div className="font-semibold">{r.company_name}</div><b>{fmtMoney(r.amount)}</b></div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500"><TypeBadge t={r.type} /><ProductTag name={r.product_name} color={r.product_color} />{fmtDate(r.sale_date)}</div>
              {(r.domain || r.hosting_link) && <div className="flex flex-wrap items-center gap-2 text-xs"><DomainCell value={r.domain} /><HostingCell value={r.hosting_link} /></div>}
            </div>
          ))}
        </div>
        {!rows.length && <Empty text={loading ? 'Loading...' : 'No sales found for this filter'} />}
        <Pager {...pg} total={rows.length} />
      </Panel>
    </div>
  );
}
