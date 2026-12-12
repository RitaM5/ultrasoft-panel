import { useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { useToast } from '../toast.jsx';
import { Field, inputCls, btnPrimary, PasswordInput } from '../ui.jsx';

export default function Profile() {
  const { user, setUser } = useAuth();
  const [f, setF] = useState({ name: user.name, current_password: '', new_password: '' });
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { user: u } = await api('/auth/profile', { method: 'PUT', body: f });
      setUser(u);
      setF({ ...f, current_password: '', new_password: '' });
      toast.success('Profile saved');
    } catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };

  return (
    <div className="mx-auto max-w-lg space-y-4">
      <h1 className="text-2xl font-bold">Profile</h1>
      <form onSubmit={submit} noValidate className="space-y-4 rounded-xl bg-white p-5 shadow-sm">
        <Field label="Email"><input className={`${inputCls} bg-slate-50`} value={user.email} disabled /></Field>
        <Field label="Name"><input className={inputCls} value={f.name} onChange={set('name')} required /></Field>
        <div className="border-t border-slate-100 pt-4">
          <p className="mb-3 text-sm text-slate-500">Leave blank to keep your current password.</p>
          <div className="space-y-4">
            <Field label="Current password"><PasswordInput value={f.current_password} onChange={set('current_password')} autoComplete="current-password" /></Field>
            <Field label="New password"><PasswordInput value={f.new_password} onChange={set('new_password')} autoComplete="new-password" /></Field>
          </div>
        </div>
        <button className={btnPrimary} disabled={busy}>{busy ? 'Saving...' : 'Save changes'}</button>
      </form>
    </div>
  );
}
