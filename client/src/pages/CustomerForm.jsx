import { useState } from 'react';
import { api } from '../api.js';
import { useToast } from '../toast.jsx';
import { Field, inputCls, btnPrimary, btnGhost, addYear, todayStr, PasswordInput } from '../ui.jsx';

const DEVICES = ['Admin', 'User', 'User+Admin', 'Admin+User', 'Other'];

export default function CustomerForm({ customer, products, onSaved, onClose }) {
  const editing = !!customer;
  const [f, setF] = useState(() => customer ? {
    ...customer,
    amount: customer.amount ?? '',
    active_date: customer.active_date || '', renew_date: customer.renew_date || '',
  } : {
    product_id: products[0]?.id || '', company_name: '', name: '', email: '', mobile: '', office_address: '',
    licence_email: '', licence_password: '', domain: '', hosting_link: '', device_id: '', device: '', sales_person: '', amount: '',
    active_date: todayStr(), renew_date: addYear(todayStr()),
  });
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  // New customer: renew date follows active date (+1 year) automatically
  const setActive = (e) => setF({ ...f, active_date: e.target.value, ...(editing ? {} : { renew_date: addYear(e.target.value) }) });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api(editing ? `/customers/${customer.id}` : '/customers', { method: editing ? 'PUT' : 'POST', body: f });
      toast.success(editing ? 'Customer updated' : 'Customer added');
      onSaved();
    } catch (e) { toast.error(e.message); setBusy(false); }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Product">
          <select className={inputCls} value={f.product_id || ''} onChange={set('product_id')}>
            <option value="">No product</option>
            {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </Field>
        <Field label="Company name"><input className={inputCls} value={f.company_name || ''} onChange={set('company_name')} /></Field>
        <Field label="Contact name"><input className={inputCls} value={f.name || ''} onChange={set('name')} /></Field>
        <Field label="Mobile"><input className={inputCls} value={f.mobile || ''} onChange={set('mobile')} /></Field>
        <Field label="Email"><input type="email" className={inputCls} value={f.email || ''} onChange={set('email')} /></Field>
        <Field label="Office address"><input className={inputCls} value={f.office_address || ''} onChange={set('office_address')} /></Field>
        <Field label="Licence email"><input className={inputCls} value={f.licence_email || ''} onChange={set('licence_email')} /></Field>
        <Field label="Licence password"><PasswordInput value={f.licence_password || ''} onChange={set('licence_password')} autoComplete="off" /></Field>
        <Field label="Domain"><input className={inputCls} value={f.domain || ''} onChange={set('domain')} placeholder="example.com" /></Field>
        <Field label="Hosting link"><input className={inputCls} value={f.hosting_link || ''} onChange={set('hosting_link')} placeholder="https://cpanel.example.com" /></Field>
        <Field label="Device ID"><input className={inputCls} value={f.device_id || ''} onChange={set('device_id')} /></Field>
        <Field label="Device">
          <select className={inputCls} value={f.device || ''} onChange={set('device')}>
            <option value="">Select device</option>
            {DEVICES.map((d) => <option key={d}>{d}</option>)}
          </select>
        </Field>
        <Field label="Sales person"><input className={inputCls} value={f.sales_person || ''} onChange={set('sales_person')} /></Field>
        <Field label="Amount (Tk)"><input type="number" min="0" step="0.01" className={inputCls} value={f.amount} onChange={set('amount')} /></Field>
        <Field label="Active date"><input type="date" className={inputCls} value={f.active_date || ''} onChange={setActive} /></Field>
        <Field label="Renew date *"><input type="date" className={inputCls} value={f.renew_date || ''} onChange={set('renew_date')} required /></Field>
      </div>
      <div className="flex justify-end gap-3 pt-2">
        <button type="button" className={btnGhost} onClick={onClose}>Cancel</button>
        <button className={btnPrimary} disabled={busy}>{busy ? 'Saving...' : editing ? 'Save changes' : 'Add customer'}</button>
      </div>
    </form>
  );
}
