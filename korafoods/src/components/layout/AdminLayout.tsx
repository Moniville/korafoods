import {
  CalendarHeart,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShoppingBag,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { KoraLogo } from '../shared/KoraLogo';
import { useAdminAuthStore } from '../../features/auth/useAdminAuthStore';

const ADMIN_NAV = [
  { to: '/admin', label: 'Overview', Icon: LayoutDashboard, end: true },
  { to: '/admin/orders', label: 'Orders', Icon: ShoppingBag, end: false },
  { to: '/admin/menu', label: 'Menu & Portions', Icon: UtensilsCrossed, end: false },
  { to: '/admin/catering', label: 'Catering & Quotes', Icon: CalendarHeart, end: false },
  { to: '/admin/settings', label: 'Settings & Zones', Icon: Settings, end: false },
];

export function AdminLayout({ children }: { children: ReactNode }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const clearToken = useAdminAuthStore((s) => s.clearToken);
  const location = useLocation();

  const currentNav =
    ADMIN_NAV.find((item) =>
      item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)
    ) ?? ADMIN_NAV[0];

  const SidebarContent = (
    <div className="flex flex-col h-full justify-between p-5 bg-surface-container-low border-r border-outline-variant">
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <Link to="/admin" aria-label="KORA Admin Home" className="inline-flex items-center gap-2">
            <KoraLogo variant="integrated" size="sm" />
            <span className="font-label text-xs font-medium text-secondary">Admin</span>
          </Link>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="lg:hidden p-1.5 rounded-lg hover:bg-surface-container"
            aria-label="Close admin sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav aria-label="Admin navigation" className="flex flex-col gap-1.5">
          {ADMIN_NAV.map((item) => {
            const Icon = item.Icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setDrawerOpen(false)}
                className={({ isActive }) =>
                  `min-h-[44px] px-3.5 py-2.5 rounded-xl flex items-center gap-3 font-label text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-primary text-on-primary'
                      : 'text-on-surface hover:bg-surface-container'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="flex flex-col gap-2 pt-4 border-t border-outline-variant">
        <Link
          to="/"
          className="min-h-[42px] px-3.5 py-2 rounded-xl border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-xs font-medium flex items-center justify-between hover:border-primary"
        >
          <span>View Public Storefront</span>
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>

        <button
          type="button"
          onClick={clearToken}
          className="min-h-[42px] px-3.5 py-2 rounded-xl text-error hover:bg-error-container/50 font-label text-xs font-medium flex items-center gap-2"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-surface text-on-surface flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-charcoal/40" onClick={() => setDrawerOpen(false)} />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full">{SidebarContent}</aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 bg-surface-container-lowest border-b border-outline-variant px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open admin sidebar"
              className="lg:hidden w-10 h-10 inline-flex items-center justify-center rounded-lg hover:bg-surface-container"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="font-title text-base sm:text-lg font-semibold text-on-surface">
                {currentNav.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <span className="px-2.5 py-1 rounded-full bg-tertiary-container text-on-tertiary-container font-label font-medium">
              Port Harcourt Operations
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
