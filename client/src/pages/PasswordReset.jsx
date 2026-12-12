import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { KeyRound, ArrowLeft } from 'lucide-react';
import { api } from '../api.js';
import { useToast } from '../toast.jsx';
import { Field, inputCls, btnPrimary, PasswordInput } from '../ui.jsx';

function Shell({ title, subtitle, children }) {
  return (
    <div className="grid min-h-screen place-items-center p-6">
      <div className="w-full max-w-sm">
        <div className="mb-5 grid h-12 w-12 place-items-center rounded-xl bg-indigo-100 text-indigo-600"><KeyRound /></div>
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="mb-5 mt-1 text-sm text-slate-500">{subtitle}</p>
        {children}
        <Link to="/login" className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:underline">
          <ArrowLeft size={14} /> Back to login
        </Link>
      </div>
    </div>
  );
}

export function ForgotPassword() {
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api('/auth/forgot-password', { method: 'POST', body: { email } });
      setSent(true);
      toast.success('If this is the super admin email, a reset link has been sent');
    } catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };

  return (
    <Shell title="Forgot password?" subtitle="Super admin only. Enter the super admin email and we will send a reset link. Admins should ask the super admin to set a new password.">
      {sent ? (
        <div className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
          If <b>{email}</b> is the super admin email, a reset link is on its way. The link is valid for 1 hour.
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4">
          <Field label="Email"><input type="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} autoFocus /></Field>
          <button className={`${btnPrimary} w-full`} disabled={busy}>{busy ? 'Sending...' : 'Send reset link'}</button>
        </form>
      )}
    </Shell>
  );
}

export function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const toast = useToast();
  const nav = useNavigate();
  const [p1, setP1] = useState('');
  const [p2, setP2] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (p1 !== p2) return toast.error('Passwords do not match');
    setBusy(true);
    try {
      await api('/auth/reset-password', { method: 'POST', body: { token, password: p1 } });
      toast.success('Password changed. Please log in with your new password.');
      nav('/login');
    } catch (e) { toast.error(e.message); setBusy(false); }
  };

  return (
    <Shell title="Set a new password" subtitle="Choose a password with at least 6 characters.">
      {!token ? (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">This reset link is not valid. Please request a new one.</div>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4">
          <Field label="New password"><PasswordInput value={p1} onChange={(e) => setP1(e.target.value)} autoComplete="new-password" autoFocus /></Field>
          <Field label="Confirm new password"><PasswordInput value={p2} onChange={(e) => setP2(e.target.value)} autoComplete="new-password" /></Field>
          <button className={`${btnPrimary} w-full`} disabled={busy}>{busy ? 'Saving...' : 'Change password'}</button>
        </form>
      )}
    </Shell>
  );
}
