import { useState, type ReactNode } from 'react';
import { NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  ReceiptIndianRupee,
  Settings,
  Target,
  X,
} from 'lucide-react';
import { Brand } from './components/Shared';
import { useAuth } from './context/AuthContext';
import { currentMonthLabel } from './lib/format';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { AuthPage } from './pages/AuthPage';
import { BudgetsPage } from './pages/BudgetsPage';
import { CategoriesPage } from './pages/CategoriesPage';
import { LandingPage } from './pages/LandingPage';
import { OverviewPage } from './pages/OverviewPage';
import { SettingsPage } from './pages/SettingsPage';
import { TransactionsPage } from './pages/TransactionsPage';

const NAV_LINKS = [
  ['overview', 'Overview', LayoutDashboard],
  ['transactions', 'Transactions', ReceiptIndianRupee],
  ['budgets', 'Budgets', Target],
  ['analytics', 'Analytics', BarChart3],
  ['categories', 'Categories', BookOpen],
  ['settings', 'Settings', Settings],
] as const;

function Protected({ children }: { children: ReactNode }) {
  const { user, ready } = useAuth();
  if (!ready) return <div className="screen-load">Loading your workspace…</div>;
  return user ? children : <Navigate to="/login" replace />;
}

function QuickAdd() {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      className="button primary small"
      onClick={() => navigate('/transactions?new=1')}
    >
      <Plus size={16} /> Add transaction
    </button>
  );
}

function Shell() {
  const { user, logout } = useAuth();
  const [mobile, setMobile] = useState(false);
  const { pathname } = useLocation();
  const currentTitle = pathname.slice(1).split('/')[0] || 'Overview';

  return (
    <div className="shell">
      {mobile && (
        <div
          className="mobile-backdrop"
          aria-hidden="true"
          onClick={() => setMobile(false)}
        />
      )}
      <aside className={mobile ? 'open' : ''}>
        <div className="side-top">
          <Brand />
          <button
            type="button"
            className="mobile-only"
            aria-label="Close navigation menu"
            onClick={() => setMobile(false)}
          >
            <X size={20} />
          </button>
        </div>
        <nav aria-label="Workspace navigation">
          {NAV_LINKS.map(([to, label, Icon]) => (
            <NavLink key={to} to={`/${to}`} onClick={() => setMobile(false)}>
              <Icon size={19} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="profile">
          <div className="avatar" aria-hidden="true">
            {user?.name?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div>
            <b>{user?.name}</b>
            <small>{user?.email}</small>
          </div>
          <button type="button" title="Logout" aria-label="Logout" onClick={logout}>
            <LogOut size={18} />
          </button>
        </div>
      </aside>
      <section className="content">
        <header>
          <button
            type="button"
            className="mobile-menu"
            aria-label="Open navigation menu"
            onClick={() => setMobile(true)}
          >
            <Menu size={20} />
          </button>
          <div>
            <p className="crumb">Personal finance</p>
            <h1>{currentTitle}</h1>
          </div>
          <div className="header-actions">
            <span>{currentMonthLabel}</span>
            <QuickAdd />
          </div>
        </header>
        <Routes>
          <Route path="/overview" element={<OverviewPage />} />
          <Route path="/transactions" element={<TransactionsPage />} />
          <Route path="/budgets" element={<BudgetsPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/overview" replace />} />
        </Routes>
      </section>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<AuthPage />} />
      <Route path="/register" element={<AuthPage register />} />
      <Route
        path="/*"
        element={
          <Protected>
            <Shell />
          </Protected>
        }
      />
    </Routes>
  );
}
