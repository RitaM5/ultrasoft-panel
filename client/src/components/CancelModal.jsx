import { useState } from 'react';
import { Ban } from 'lucide-react';
import { api } from '../api.js';
import { useToast } from '../toast.jsx';
import Modal from './Modal.jsx';
import { Field, inputCls, btnGhost, todayStr } from '../ui.jsx';

const REASONS = ['Too expensive', 'Switched to another software', 'Business closed', 'Not using it anymore', 'Not reachable'];

export default function CancelModal({ customer, onClose, onDone }) {
  const toast = useToast();
  const [reason, setReason] = useState('');
  const [date, setDate] = useState(todayStr());
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api(`/customers/${customer.id}/cancel`, { method: 'POST', body: { reason, date } });
      toast.success(`${customer.display_name || customer.company_name} cancelled`);
      onDone();
    } catch (err) { toast.error(err.message); setBusy(false); }
  };

  return (
    <Modal title="Cancel customer" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-800">
          <b>{customer.display_name || customer.company_name}</b> will not renew. They are removed from the renewal lists and shown in <b>Reports → Cancelled</b>. You can reactivate them any time.
        </div>
        <Field label="Cancel date"><input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} required /></Field>
        <div>
          <span className="mb-1 block text-sm font-medium text-slate-700">Reason (optional)</span>
          <div className="mb-2 flex flex-wrap gap-2">
            {REASONS.map((r) => (
              <button type="button" key={r} onClick={() => setReason(r)}
                className={`rounded-full px-3 py-1 text-xs font-semibold ${reason === r ? 'bg-red-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>{r}</button>
            ))}
          </div>
          <textarea rows={3} className={inputCls} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why is this customer cancelling?" />
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" className={btnGhost} onClick={onClose}>Keep customer</button>
          <button disabled={busy} className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60">
            <Ban size={16} /> Confirm cancel
          </button>
        </div>
      </form>
    </Modal>
  );
}
