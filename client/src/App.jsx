import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';
import Layout from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import { ForgotPassword, ResetPassword } from './pages/PasswordReset.jsx';
import Pending from './pages/Pending.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Customers from './pages/Customers.jsx';
import Users from './pages/Users.jsx';
import Products from './pages/Products.jsx';
import Profile from './pages/Profile.jsx';
import SalesReport from './pages/reports/SalesReport.jsx';
import UpcomingReport from './pages/reports/UpcomingReport.jsx';
import CancelledReport from './pages/reports/CancelledReport.jsx';

function Gate() {
  const { user, loading } = useAuth();
  if (loading) return <div className="grid min-h-screen place-items-center text-slate-500">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  // Registered but not approved by super admin -> sees nothing of the panel
  if (!['admin', 'super_admin'].includes(user.role)) return <Pending />;
  return <Layout />;
}

function SuperOnly({ children }) {
  const { user } = useAuth();
  return user.role === 'super_admin' ? children : <Navigate to="/" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route element={<Gate />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/customers" element={<Customers />} />
        <Route path="/reports" element={<Navigate to="/reports/sales" replace />} />
        <Route path="/reports/sales" element={<SalesReport />} />
        <Route path="/reports/upcoming" element={<UpcomingReport />} />
        <Route path="/reports/cancelled" element={<CancelledReport />} />
        <Route path="/products" element={<Products />} />
        <Route path="/users" element={<SuperOnly><Users /></SuperOnly>} />
        <Route path="/profile" element={<SuperOnly><Profile /></SuperOnly>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
