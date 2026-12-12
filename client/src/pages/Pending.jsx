import { useState } from 'react';
import { Hourglass, LogOut, RefreshCw } from 'lucide-react';
import { useAuth } from '../AuthContext.jsx';
import { btnGhost, btnPrimary } from '../ui.jsx';

// Shown instead of the whole panel until the super admin gives access
export default function Pending() {
  const { user, logout, refresh } = useAuth();
  const [busy, setBusy] = useState(false);
  const rejected = user.status === 'rejected';

  return (
    <div className="grid min-h-screen place-items-center p-6">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-amber-100 text-amber-600"><Hourglass /></div>
        <h1 className="text-xl font-bold">{rejected ? 'Access not granted' : 'Waiting for approval'}</h1>
        <p className="mt-2 text-sm text-slate-500">
          {rejected
            ? 'The super admin has not given you access to this panel. Please contact them.'
            : `Hi ${user.name}, your account is created. You can use the panel once the super admin gives you admin access.`}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <button className={btnPrimary} disabled={busy} onClick={async () => { setBusy(true); await refresh(); setBusy(false); }}>
            <RefreshCw size={16} /> Check again
          </button>
          <button className={btnGhost} onClick={logout}><LogOut size={16} /> Log out</button>
        </div>
      </div>
    </div>
  );
}
