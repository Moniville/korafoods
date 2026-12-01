import { CalendarHeart, Clock, CreditCard, ShoppingBag, TrendingUp, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAdminOverviewQuery } from '../../hooks/useKoraQueries';
import { formatNairaFromKobo } from '../../utils/currency';

export function AdminOverviewPage() {
  const { data, isLoading, isError, refetch } = useAdminOverviewQuery(true);
  const summary = data?.summary;

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {[0, 1, 2, 3, 4, 5].map((n) => (
          <div
            key={n}
            className="h-32 rounded-2xl bg-surface-container animate-pulse border border-outline-variant"
          />
        ))}
      </div>
    );
  }

  if (isError || !summary) {
    return (
      <div className="bg-error-container text-on-error-container rounded-2xl p-6 flex items-center justify-between">
        <div>
          <p className="font-title text-base font-semibold">Unable to load dashboard overview</p>
          <p className="font-body text-xs mt-1">Check server status and try again.</p>
        </div>
        <button
          type="button"
          onClick={() => refetch()}
          className="px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-xs font-medium"
        >
          Retry
        </button>
      </div>
    );
  }

  const kpis = [
    {
      label: 'Total Orders',
      value: String(summary.total_orders),
      sub: `${summary.pending_orders} pending · ${summary.completed_orders} completed`,
      Icon: ShoppingBag,
    },
    {
      label: 'Revenue Collected',
      value: formatNairaFromKobo(summary.simulated_revenue_kobo),
      sub: 'Verified online & deposit payments',
      Icon: TrendingUp,
    },
    {
      label: 'Outstanding Balances',
      value: formatNairaFromKobo(summary.outstanding_balances_kobo),
      sub: 'Pay-on-delivery & deposit remainders',
      Icon: Wallet,
    },
    {
      label: 'Catering Enquiries',
      value: String(summary.catering_enquiries_count),
      sub: `${summary.new_catering_enquiries} new awaiting review`,
      Icon: CalendarHeart,
    },
    {
      label: 'Pending Kitchen Queue',
      value: String(summary.pending_orders),
      sub: 'Pending, confirmed & preparing',
      Icon: Clock,
    },
    {
      label: 'Completed / Delivered',
      value: String(summary.completed_orders),
      sub: 'Fulfilled Port Harcourt orders',
      Icon: CreditCard,
    },
  ];

  return (
    <div className="flex flex-col gap-8">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {kpis.map((kpi) => {
          const Icon = kpi.Icon;
          return (
            <div
              key={kpi.label}
              className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-5 flex items-start justify-between gap-4"
            >
              <div>
                <p className="font-label text-xs font-medium text-on-surface-variant">
                  {kpi.label}
                </p>
                <p className="font-mono text-2xl sm:text-3xl font-semibold text-on-surface tabular-nums mt-1.5">
                  {kpi.value}
                </p>
                <p className="font-body text-xs text-on-surface-variant mt-1.5">
                  {kpi.sub}
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5" aria-hidden="true" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-6">
          <div className="mb-4">
            <h2 className="font-headline text-xl font-semibold text-on-surface">
              Revenue by Category (₦)
            </h2>
            <p className="font-body text-xs text-on-surface-variant">
              Order line totals grouped by menu category
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.revenue_by_category} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#cbc6be" vertical={false} />
                <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#494641' }} />
                <YAxis tick={{ fontSize: 11, fill: '#494641' }} />
                <Tooltip
                  formatter={(value) => [`₦${Number(value ?? 0).toLocaleString('en-NG')}`, 'Revenue']}
                />
                <Bar dataKey="revenue_naira" fill="#243b30" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-6">
          <div className="mb-4">
            <h2 className="font-headline text-xl font-semibold text-on-surface">
              Orders by Status
            </h2>
            <p className="font-body text-xs text-on-surface-variant">
              Current kitchen &amp; delivery distribution
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.orders_by_status} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#cbc6be" vertical={false} />
                <XAxis dataKey="status" tick={{ fontSize: 11, fill: '#494641' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#494641' }} />
                <Tooltip />
                <Bar dataKey="count" fill="#d18b50" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Popular Dishes + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 bg-surface-container-lowest border border-outline-variant rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-headline text-xl font-semibold text-on-surface">
              Popular Dishes
            </h2>
            <Link to="/admin/menu" className="font-label text-xs font-medium text-primary hover:underline">
              Manage Menu
            </Link>
          </div>
          {summary.popular_dishes.length === 0 ? (
            <p className="text-sm text-on-surface-variant">No dish order history yet.</p>
          ) : (
            <div className="divide-y divide-outline-variant text-sm">
              {summary.popular_dishes.map((dish) => (
                <div key={dish.name} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-medium text-on-surface">{dish.name}</p>
                    <p className="font-body text-xs text-on-surface-variant">
                      {dish.count} {dish.count === 1 ? 'portion' : 'portions'} ordered
                    </p>
                  </div>
                  <span className="font-mono font-semibold text-primary tabular-nums">
                    {formatNairaFromKobo(dish.revenue_kobo)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-6 bg-surface-container-lowest border border-outline-variant rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-headline text-xl font-semibold text-on-surface">
              Recent Activity
            </h2>
            <Link to="/admin/orders" className="font-label text-xs font-medium text-primary hover:underline">
              All Orders
            </Link>
          </div>
          <div className="divide-y divide-outline-variant text-sm">
            {summary.recent_activities.map((act) => (
              <div key={act.id} className="py-3 flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-on-surface">{act.title}</p>
                  </div>
                  <p className="font-body text-xs text-on-surface-variant mt-0.5">
                    {act.subtitle}
                  </p>
                </div>
                <span className="font-mono text-[11px] text-on-surface-variant shrink-0">
                  {new Date(act.timestamp).toLocaleDateString('en-NG', {
                    month: 'short',
                    day: 'numeric',
                  })}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
