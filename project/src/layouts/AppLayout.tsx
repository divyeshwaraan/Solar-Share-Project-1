import { useState } from 'react';
import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
import { Sun, Menu, X, LayoutDashboard, Calculator, Building2, PieChart, Wallet, Activity, Vote, Settings, LogOut, Sprout, Zap, PanelsTopLeft, Scale, Wrench } from 'lucide-react';
import { useStore, useApartmentData } from '@/lib/store';
import type { Role } from '@/lib/types';

export const navItems = (role: Role | undefined, hasApartment: boolean) => {
  if (!role) {
    return [
      { to: '/calculator', label: 'Calculator', icon: Calculator },
      { to: '/planner', label: 'Rooftop Planner', icon: PanelsTopLeft },
      { to: '/login', label: 'Sign in', icon: LayoutDashboard },
    ];
  }
  if (role === 'admin') {
    if (!hasApartment) return [{ to: '/apartment/new', label: 'Register apartment', icon: Building2 }];
    return [
      { to: '/admin', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/calculator', label: 'Calculator', icon: Calculator },
      { to: '/planner', label: 'Rooftop Planner', icon: PanelsTopLeft },
      { to: '/solar-plan', label: 'Solar Plan', icon: Scale },
      { to: '/maintenance', label: 'Maintenance', icon: Wrench },
      { to: '/project', label: 'Solar Project', icon: Zap },
      { to: '/allocation', label: 'Allocation', icon: PieChart },
      { to: '/monitoring', label: 'Monitoring', icon: Activity },
      { to: '/voting', label: 'Voting', icon: Vote },
      { to: '/settings', label: 'Settings', icon: Settings },
    ];
  }
  if (!hasApartment) return [{ to: '/join', label: 'Join apartment', icon: Building2 }];
  return [
    { to: '/resident', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/calculator', label: 'Calculator', icon: Calculator },
    { to: '/planner', label: 'Rooftop Planner', icon: PanelsTopLeft },
    { to: '/solar-plan', label: 'Solar Plan', icon: Scale },
    { to: '/maintenance', label: 'Maintenance', icon: Wrench },
    { to: '/project', label: 'Solar Project', icon: Zap },
    { to: '/wallet', label: 'Wallet', icon: Wallet },
    { to: '/monitoring', label: 'Monitoring', icon: Activity },
    { to: '/voting', label: 'Voting', icon: Vote },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];
};

export default function AppLayout() {
  const { user, logout } = useStore();
  const { apartment } = useApartmentData();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const items = navItems(user?.role, Boolean(apartment));

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const NavLinks = ({ onNavigate }: { onNavigate?: () => void }) => (
    <>
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          onClick={onNavigate}
          className={({ isActive }) =>
            `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
              isActive ? 'bg-emerald-50 text-emerald-800' : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
            }`
          }
        >
          <item.icon className="h-4 w-4" />
          {item.label}
        </NavLink>
      ))}
    </>
  );

  return (
    <div className="flex min-h-screen flex-col bg-stone-50">
      <header className="sticky top-0 z-40 border-b border-stone-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to={user ? (user.role === 'admin' ? '/admin' : '/resident') : '/'} className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <Sun className="h-5 w-5" />
            </span>
            <span className="text-lg font-bold tracking-tight text-stone-900">
              Solar<span className="text-emerald-600">Share</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex">
            <NavLinks />
          </nav>

          <div className="flex items-center gap-3">
            {user ? (
              <div className="hidden items-center gap-3 sm:flex">
                <div className="text-right">
                  <p className="text-sm font-semibold leading-tight text-stone-900">{user.name}</p>
                  <p className="text-xs leading-tight text-stone-500">
                    {user.role === 'admin' ? 'Admin' : 'Resident'}
                    {apartment ? ` · ${apartment.name}` : ''}
                  </p>
                </div>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-stone-600 transition hover:bg-stone-100 hover:text-stone-900"
                >
                  <LogOut className="h-4 w-4" /> Sign out
                </button>
              </div>
            ) : (
              <div className="hidden items-center gap-2 sm:flex">
                <Link to="/login" className="rounded-lg px-3 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-100">
                  Sign in
                </Link>
                <Link to="/register" className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700">
                  Get started
                </Link>
              </div>
            )}
            <button
              className="rounded-lg p-2 text-stone-700 transition hover:bg-stone-100 lg:hidden"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="Toggle menu"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="border-t border-stone-200 bg-white px-4 py-3 lg:hidden">
            <nav className="flex flex-col gap-1">
              <NavLinks onNavigate={() => setMenuOpen(false)} />
              {user ? (
                <button
                  onClick={() => { setMenuOpen(false); handleLogout(); }}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-stone-600 transition hover:bg-stone-100"
                >
                  <LogOut className="h-4 w-4" /> Sign out ({user.name})
                </button>
              ) : (
                <Link to="/register" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-stone-600 hover:bg-stone-100">
                  <Sprout className="h-4 w-4" /> Get started
                </Link>
              )}
            </nav>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <Outlet />
      </main>

      <footer className="border-t border-stone-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <p className="text-center text-xs text-stone-500">
            SolarShare — a prototype for estimating, registering and managing shared rooftop solar in apartment communities.
            Figures are illustrative estimates; a professional site survey is required. Not connected to any utility (BESCOM or
            otherwise) and does not transfer electricity credits automatically.
          </p>
        </div>
      </footer>
    </div>
  );
}
