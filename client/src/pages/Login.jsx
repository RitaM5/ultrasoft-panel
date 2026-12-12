import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { CalendarClock } from 'lucide-react';
import { useAuth } from '../AuthContext.jsx';
import { useToast } from '../toast.jsx';
import { inputCls, btnPrimary, Field, PasswordInput } from '../ui.jsx';

export default function Login() {
  const { user, login } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const [f, setF] = useState({ email: '', password: '' });
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await login(f.email, f.password);
      toast.success('Logged in successfully');
      nav('/');
    } catch (e) {
      toast.error(e.message);
    } finally { setBusy(false); }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-slate-900 p-12 text-white lg:flex">
        <div className="flex items-center gap-2 text-xl font-bold"><CalendarClock className="text-indigo-400" /> Ultrasoft Panel</div>
        <div>
          <h1 className="max-w-md text-4xl font-bold leading-tight">Know which customers renew next, before they lapse.</h1>
          <p className="mt-4 max-w-md text-slate-400">Customer records and yearly renewal dates for every product, in one place.</p>
        </div>
        <div className="text-sm text-slate-500">Accounts are created by the super admin.</div>
      </div>

      <div className="flex items-center justify-center p-6">
        <form onSubmit={submit} noValidate className="w-full max-w-sm space-y-4">
          <div>
            <h2 className="text-2xl font-bold">Log in</h2>
            <p className="mt-1 text-sm text-slate-500">Enter your email and password.</p>
          </div>
          <Field label="Email"><input type="email" className={inputCls} value={f.email} onChange={set('email')} autoComplete="username" /></Field>
          <Field label="Password"><PasswordInput value={f.password} onChange={set('password')} autoComplete="current-password" /></Field>
          <div className="-mt-2 text-right">
            <Link to="/forgot-password" className="text-sm font-medium text-indigo-600 hover:underline">Forgot password? (super admin)</Link>
          </div>
          <button className={`${btnPrimary} w-full`} disabled={busy}>{busy ? 'Please wait...' : 'Log in'}</button>
          <p className="text-center text-sm text-slate-500">Admin and forgot your password? Ask the super admin to set a new one for you.</p>
        </form>
      </div>
    </div>
  );
}
