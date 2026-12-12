import { useEffect, useState } from 'react';
import { Check, X, Trash2, KeyRound, UserPlus, Wand2 } from 'lucide-react';
import { api } from '../api.js';
import { useToast } from '../toast.jsx';
import Modal from '../components/Modal.jsx';
import { fmtDate, Field, PasswordInput, inputCls, btnPrimary, btnGhost } from '../ui.jsx';
import { confirmBox } from '../confirm.js';

const badge = {
  pending: 'bg-amber-100 text-amber-800',
  approved: 'bg-emerald-100 text-emerald-700',
  rejected: 'bg-red-100 text-red-700',
};

function AddForm({ onClose, onSaved }) {
  const toast = useToast();
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const generate = () => {
    const chars = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const pw = Array.from(crypto.getRandomValues(new Uint32Array(10)), (n) => chars[n % chars.length]).join('');
    setF({ ...f, password: pw });
  };
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api('/users', { method: 'POST', body: f });
      toast.success(`${f.name} created as admin`);
      onSaved();
    } catch (err) { toast.error(err.message); setBusy(false); }
  };
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Field label="Full name *"><input className={inputCls} value={f.name} onChange={set('name')} autoFocus /></Field>
      <Field label="Email *"><input type="email" className={inputCls} value={f.email} onChange={set('email')} autoComplete="off" /></Field>
      <Field label="Password *">
        <div className="flex gap-2">
          <div className="flex-1"><PasswordInput value={f.password} onChange={set('password')} autoComplete="new-password" /></div>
          <button type="button" onClick={generate} className={btnGhost} title="Generate a strong password"><Wand2 size={16} /> Generate</button>
        </div>
      </Field>
      <p className="text-xs text-slate-500">The admin can login right away. Share the email and password with them. Only you (super admin) can change it later from this page.</p>
      <div className="flex justify-end gap-3">
        <button type="button" className={btnGhost} onClick={onClose}>Cancel</button>
        <button className={btnPrimary} disabled={busy}>{busy ? 'Creating...' : 'Create admin'}</button>
      </div>
    </form>
  );
}

function ResetForm({ user, onClose }) {
  const toast = useToast();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api(`/users/${user.id}/password`, { method: 'PATCH', body: { password } });
      toast.success(`New password set for ${user.name}`);
      onClose();
    } catch (e) { toast.error(e.message); setBusy(false); }
  };
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Field label={`New password for ${user.name}`}>
        <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" autoFocus />
      </Field>
      <p className="text-xs text-slate-500">Tell them the new password after saving.</p>
      <div className="flex justify-end gap-3">
        <button type="button" className={btnGhost} onClick={onClose}>Cancel</button>
        <button className={btnPrimary} disabled={busy}>{busy ? 'Saving...' : 'Set password'}</button>
      </div>
    </form>
  );
}

export default function Users() {
  const [users, setUsers] = useState([]);
  const [resetUser, setResetUser] = useState(null);
  const [adding, setAdding] = useState(false);
  const toast = useToast();
  const load = () => api('/users').then(setUsers).catch((e) => toast.error(e.message));
  useEffect(() => { load(); }, []);

  const act = async (u, action) => {
    if (action === 'delete' && !(await confirmBox({ title: `Delete ${u.name}?`, text: 'This user will be removed permanently.', confirmText: 'Yes, delete', tone: 'danger' }))) return;
    try {
      await api(`/users/${u.id}${action === 'delete' ? '' : '/' + action}`, { method: action === 'delete' ? 'DELETE' : 'PATCH' });
      toast.success({ approve: `${u.name} now has admin access`, reject: `Access removed for ${u.name}`, delete: `${u.name} deleted` }[action]);
      load();
    } catch (e) { toast.error(e.message); }
  };

  const pending = users.filter((u) => u.status === 'pending' && u.role !== 'super_admin').length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Admin access</h1>
          <p className="text-sm text-slate-500">
            Create admin accounts for your team. There is no public signup, only you can add people here.
            {pending > 0 && <b className="ml-1 text-amber-700">{pending} old signup(s) waiting for approval.</b>}
          </p>
        </div>
        <button className={btnPrimary} onClick={() => setAdding(true)}><UserPlus size={16} /> Add admin</button>
      </div>

      <div className="divide-y divide-slate-100 rounded-xl bg-white shadow-sm">
        {users.map((u) => (
          <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate font-semibold">{u.name}</span>
                {u.role === 'super_admin'
                  ? <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-700">Super admin</span>
                  : <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${badge[u.status]}`}>
                      {u.role === 'admin' ? 'Admin' : u.status === 'pending' ? 'Pending' : 'No access'}
                    </span>}
              </div>
              <div className="truncate text-sm text-slate-500">{u.email} · joined {fmtDate(u.created_at.slice(0, 10))}</div>
            </div>
            {u.role !== 'super_admin' && (
              <div className="flex gap-2">
                {u.role !== 'admin' && (
                  <button onClick={() => act(u, 'approve')} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-emerald-700">
                    <Check size={15} /> Give access
                  </button>
                )}
                {(u.role === 'admin' || u.status === 'pending') && (
                  <button onClick={() => act(u, 'reject')} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium hover:bg-slate-50">
                    <X size={15} /> {u.role === 'admin' ? 'Remove access' : 'Reject'}
                  </button>
                )}
                <button onClick={() => setResetUser(u)} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100" title="Set new password"><KeyRound size={16} /></button>
                <button onClick={() => act(u, 'delete')} className="rounded-lg p-2 text-red-600 hover:bg-red-50" title="Delete user"><Trash2 size={16} /></button>
              </div>
            )}
          </div>
        ))}
      </div>
      {adding && (
        <Modal title="Add admin" onClose={() => setAdding(false)}>
          <AddForm onClose={() => setAdding(false)} onSaved={() => { setAdding(false); load(); }} />
        </Modal>
      )}
      {resetUser && (
        <Modal title="Set new password" onClose={() => setResetUser(null)}>
          <ResetForm user={resetUser} onClose={() => setResetUser(null)} />
        </Modal>
      )}
    </div>
  );
}
