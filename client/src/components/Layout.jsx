import { useState } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { LayoutDashboard, Users, Package, ShieldCheck, UserCircle, LogOut, Menu, X, ChevronDown, CalendarClock, BarChart3, TrendingUp, Ban } from 'lucide-react';
import { useAuth } from '../AuthContext.jsx';
import { useToast } from '../toast.jsx';

export default function Layout() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);      // mobile sidebar
  const [menu, setMenu] = useState(false);      // avatar dropdown
  const { pathname } = useLocation();
  const inReports = pathname.startsWith('/reports');
  const [reportsOpen, setReportsOpen] = useState(inReports);  // Reports dropdown in sidebar
  const reports = [
    { to: '/reports/sales', label: 'Sale / Renewal', icon: TrendingUp },
    { to: '/reports/upcoming', label: 'Upcoming renewals', icon: CalendarClock },
    { to: '/reports/cancelled', label: 'Cancelled', icon: Ban },
  ];

  const items = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/customers', label: 'Customers', icon: Users },
    { to: '/products', label: 'Products', icon: Package },
    ...(user.role === 'super_admin' ? [
      { to: '/users', label: 'Admin access', icon: ShieldCheck },
      { to: '/profile', label: 'Profile', icon: UserCircle },   // Profile is for the super admin only
    ] : []),
  ];

  const initials = user.name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  const doLogout = () => { logout(); nav('/login'); toast.success('Logged out'); };

  const link = ({ isActive }) =>
    `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
      isActive ? 'bg-indigo-500/20 text-white' : 'text-slate-300 hover:bg-white/5 hover:text-white'}`;

  return (
    <div className="min-h-screen">
      {open && <div className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden" onClick={() => setOpen(false)} />}

      <aside className={`fixed inset-y-0 left-0 z-40 w-64 bg-slate-900 p-4 transition-transform lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="mb-6 flex items-center justify-between px-2 pt-1">
          <div className="flex items-center gap-2 text-white">
            <CalendarClock className="text-indigo-400" />
            <span className="text-lg font-bold">Ultrasoft Panel</span>
          </div>
          <button className="text-slate-400 lg:hidden" onClick={() => setOpen(false)}><X size={20} /></button>
        </div>
        <nav className="space-y-1">
          {items.map((i) => (
            <div key={i.label}>
              <NavLink to={i.to} end={i.end} className={link} onClick={() => setOpen(false)}>
                <i.icon size={18} /> {i.label}
              </NavLink>
              {i.label === 'Customers' && (
                <div>
                  <button onClick={() => setReportsOpen(!reportsOpen)} aria-expanded={reportsOpen}
                    className={`mt-1 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                      inReports ? 'bg-indigo-500/20 text-white' : 'text-slate-300 hover:bg-white/5 hover:text-white'}`}>
                    <BarChart3 size={18} /> Reports
                    <ChevronDown size={16} className={`ml-auto transition-transform ${reportsOpen ? 'rotate-180' : ''}`} />
                  </button>
                  <div className={`grid transition-all duration-200 ${reportsOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
                    <div className="overflow-hidden">
                      <div className="ml-5 mt-1 space-y-1 border-l border-slate-700 pl-3">
                        {reports.map((r) => (
                          <NavLink key={r.to} to={r.to} onClick={() => setOpen(false)} tabIndex={reportsOpen ? 0 : -1}
                            className={({ isActive }) => `flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition ${
                              isActive ? 'bg-indigo-500/25 text-white' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}>
                            <r.icon size={15} /> {r.label}
                          </NavLink>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </nav>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
          <button className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu">
            <Menu size={22} />
          </button>
          <div className="hidden text-sm text-slate-500 lg:block">Welcome back, <b className="text-slate-800">{user.name}</b></div>

          <div className="relative">
            <button onClick={() => setMenu(!menu)} className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 hover:bg-slate-100">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-indigo-600 text-sm font-bold text-white">{initials}</span>
              <span className="hidden text-left leading-tight sm:block">
                <span className="block text-sm font-semibold">{user.name}</span>
                <span className="block text-xs text-slate-500">{user.role === 'super_admin' ? 'Super admin' : 'Admin'}</span>
              </span>
              <ChevronDown size={16} className="text-slate-500" />
            </button>
            {menu && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setMenu(false)} />
                <div className="absolute right-0 z-20 mt-2 w-52 rounded-xl border border-slate-200 bg-white p-1 shadow-lg">
                  <div className="border-b border-slate-100 px-3 py-2">
                    <div className="truncate text-sm font-semibold">{user.name}</div>
                    <div className="truncate text-xs text-slate-500">{user.email}</div>
                  </div>
                  {user.role === 'super_admin' && (
                    <button onClick={() => { setMenu(false); nav('/profile'); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-slate-50">
                      <UserCircle size={16} /> Profile
                    </button>
                  )}
                  <button onClick={doLogout} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50">
                    <LogOut size={16} /> Log out
                  </button>
                </div>
              </>
            )}
          </div>
        </header>

        <main className="p-4 sm:p-6"><Outlet /></main>
      </div>
    </div>
  );
}
