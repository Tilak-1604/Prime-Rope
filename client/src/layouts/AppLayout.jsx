import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  BarChart3,
  FileText,
  Hammer,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Receipt,
  Settings,
  ShoppingBag,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { BrandLogo } from '@/components/common/BrandLogo';
import { useAuth } from '@/features/auth/AuthContext';
import { useHealthCheck } from '@/hooks/useHealthCheck';
import { useSettingsQuery } from '@/features/settings/useSettings';
import { formatDateDDMMYYYY } from '@/utils/format';

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/purchases', label: 'Purchase', icon: ShoppingBag },
  { to: '/expenses', label: 'Expense', icon: Receipt },
  { to: '/labour', label: 'Labour', icon: Hammer },
  { to: '/sales', label: 'Sales', icon: TrendingUp },
  { to: '/gst-bill', label: 'GST Bill', icon: FileText },
  { to: '/party', label: 'Party', icon: Users },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function AppLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const { logout, user } = useAuth();
  const { data: healthData, isError: healthError } = useHealthCheck();
  const { data: settingsData } = useSettingsQuery();

  const businessName =
    settingsData?.data?.preferences?.businessName || 'Prime Rope';

  const currentNav =
    NAV_ITEMS.find((item) =>
      item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)
    ) || NAV_ITEMS[0];

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setMobileMenuOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileMenuOpen]);

  const dbConnected = healthData?.data?.database?.connected;
  const todayIST = formatDateDDMMYYYY(new Date());

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row overflow-x-clip">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:sticky lg:top-0 lg:h-[100dvh] lg:w-64 lg:shrink-0 lg:flex-col bg-slate-900 text-slate-100 border-r border-slate-800 print:hidden z-20">
        <div className="flex h-16 items-center gap-3 border-b border-slate-800 px-5">
          <BrandLogo className="h-9 w-9 rounded-lg object-contain" />
          <div className="min-w-0">
            <p className="text-base font-semibold tracking-tight text-white truncate">
              {businessName}
            </p>
            <p className="text-xs text-slate-400">Manufacturing Ledger</p>
          </div>
        </div>

        <nav
          className="flex-1 space-y-1 p-3 overflow-y-auto overscroll-contain"
          aria-label="Primary navigation"
        >
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400',
                  isActive
                    ? 'bg-slate-800 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-slate-800 p-4 space-y-3">
          <div className="text-xs text-slate-400">
            <p className="font-medium text-slate-300">
              Signed in as {user?.username || 'admin'}
            </p>
            <p className="mt-0.5">INR (₹) · Asia/Kolkata</p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={logout}
            className="w-full justify-start text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </Button>
        </div>
      </aside>

      {/* Mobile Collapsible Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50 transition-opacity"
            aria-hidden="true"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-50 flex h-full w-64 flex-col bg-slate-900 text-slate-100 shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-slate-800 px-4">
              <div className="flex items-center gap-2.5 min-w-0">
                <BrandLogo className="h-8 w-8 rounded-md object-contain" />
                <div className="min-w-0">
                  <p className="text-base font-semibold text-white truncate">
                    {businessName}
                  </p>
                  <p className="text-xs text-slate-400">Manufacturing Ledger</p>
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Close navigation menu"
                onClick={() => setMobileMenuOpen(false)}
                className="text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>

            <nav
              className="flex-1 space-y-1 p-3 overflow-y-auto overscroll-contain"
              aria-label="Mobile navigation"
            >
              {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-slate-800 text-white'
                        : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                    )
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </nav>

            <div className="border-t border-slate-800 p-3">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={logout}
                className="w-full justify-start text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </Button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="relative flex-1 flex flex-col min-w-0">
        {/* Subtle Prime Rope Logo Watermark across entire website */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none fixed inset-0 lg:left-64 flex items-center justify-center opacity-[0.035] z-0 print:hidden"
        >
          <BrandLogo className="h-72 w-72 sm:h-96 sm:w-96 object-contain" />
        </div>

        {/* Top Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 backdrop-blur-sm px-4 sm:px-6 lg:px-8 print:hidden">
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Open navigation menu"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </Button>

            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-slate-900">
                {currentNav.label}
              </span>
              <span className="hidden sm:inline text-xs text-slate-400">·</span>
              <span className="hidden sm:inline text-xs text-slate-500 tabular-nums">
                {todayIST}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {healthError ? (
              <Badge variant="destructive">API Offline</Badge>
            ) : dbConnected ? (
              <Badge variant="success">System Online</Badge>
            ) : (
              <Badge variant="warning">Connecting...</Badge>
            )}
          </div>
        </header>

        {/* Main Content Area */}
        <main className="relative z-10 flex-1 min-w-0">
          <div
            key={location.pathname}
            className="mx-auto max-w-7xl px-3 py-4 sm:p-6 lg:p-8 animate-fade-slide-up"
          >
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
