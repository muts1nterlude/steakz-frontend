import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import useApi from '../hooks/useApi';
import Alert from '../components/Alert';
import LoadingSpinner from '../components/LoadingSpinner';

interface Order {
  id: string;
  status: string;
  totalPrice: number;
  branchId: string;
  createdAt: string;
  branch?: { name: string };
}

interface Branch {
  id: string;
  name: string;
}

interface DailyTrend {
  date: string;
  revenue: number;
  orders: number;
}

interface BranchPerformance {
  branchId: string;
  branchName: string;
  totalRevenue: number;
}

interface AnalyticsResponse {
  dailyTrends: DailyTrend[];
  branchPerformance: BranchPerformance[];
}

/** Simple dependency-free SVG bar chart */
function BarChart({ data, color }: { data: { label: string; value: number }[]; color: string }) {
  const width = 560;
  const height = 220;
  const padX = 40;
  const padY = 28;
  const max = Math.max(...data.map((d) => d.value), 1);
  const barW = (width - padX * 2) / Math.max(data.length, 1);

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto" role="img">
      {/* horizontal gridlines */}
      {[0.25, 0.5, 0.75, 1].map((t) => (
        <g key={t}>
          <line
            x1={padX} x2={width - padX}
            y1={height - padY - t * (height - padY * 2)}
            y2={height - padY - t * (height - padY * 2)}
            stroke="#e7ddd3" strokeWidth="1"
          />
          <text
            x={padX - 6} y={height - padY - t * (height - padY * 2) + 4}
            textAnchor="end" fontSize="9" fill="#9b8d7f"
          >
            {Math.round(max * t)}
          </text>
        </g>
      ))}
      {/* bars */}
      {data.map((d, i) => {
        const h = (d.value / max) * (height - padY * 2);
        return (
          <g key={d.label + i}>
            <rect
              x={padX + i * barW + barW * 0.18}
              y={height - padY - h}
              width={barW * 0.64}
              height={h}
              rx="4"
              fill={color}
            >
              <title>{`${d.label}: £${d.value.toFixed(2)}`}</title>
            </rect>
            <text
              x={padX + i * barW + barW / 2}
              y={height - padY + 14}
              textAnchor="middle" fontSize="9" fill="#9b8d7f"
            >
              {d.label}
            </text>
          </g>
        );
      })}
      {/* baseline */}
      <line x1={padX} x2={width - padX} y1={height - padY} y2={height - padY} stroke="#cbb9a6" strokeWidth="1.5" />
    </svg>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const api = useApi();
  const [orders, setOrders] = useState<Order[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const isGlobalManager = user?.role === 'ADMIN' || user?.role === 'HQ_MANAGER';

  useEffect(() => {
    let mounted = true;

    async function fetchDashboard() {
      try {
        setLoading(true);
        setError('');
        const [ordersRes, branchesRes, analyticsRes] = await Promise.all([
          api.get<Order[]>('/api/orders'),
          api.get<Branch[]>('/api/branches'),
          // Graph data: only Admin / HQ Manager may call HQ analytics
          isGlobalManager
            ? api.get<AnalyticsResponse>('/api/hq/analytics')
            : Promise.resolve(null),
        ]);
        if (!mounted) return;
        setOrders(Array.isArray(ordersRes.data) ? ordersRes.data : []);
        setBranches(Array.isArray(branchesRes.data) ? branchesRes.data : []);
        setAnalytics(analyticsRes ? analyticsRes.data : null);
      } catch {
        if (mounted) setError('Unable to load dashboard data.');
      } finally {
        if (mounted) setLoading(false);
      }
    }

    void fetchDashboard();

    return () => {
      mounted = false;
    };
  }, [api, isGlobalManager]); // re-fetch when the active branch selection changes

  if (loading) return <LoadingSpinner label="Loading dashboard..." />;

  const totalRevenue = orders
    .filter((o) => o.status === 'PAID')
    .reduce((sum, o) => sum + Number(o.totalPrice), 0);

  const openOrders = orders.filter(
    (o) => o.status === 'PENDING' || o.status === 'PREPARING'
  ).length;

  const recent = [...orders]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 10);

  const trendData = (analytics?.dailyTrends ?? [])
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((t) => ({
      label: new Date(t.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
      value: t.revenue,
    }));

  const branchData = (analytics?.branchPerformance ?? [])
    .slice()
    .sort((a, b) => b.totalRevenue - a.totalRevenue)
    .map((b) => ({ label: b.branchName, value: b.totalRevenue }));

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-brand-warm/40 pb-5">
        <div>
          <h2 className="text-3xl text-text-main font-serif font-semibold tracking-tight">System Dashboard</h2>
          <p className="text-xs text-text-muted mt-1">Operational overview for the current authorized tenant scope.</p>
        </div>
        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-brand-gold/10 text-brand-gold border border-brand-gold/20">
          Active Session: {user?.role}
        </span>
      </div>

      {error && <Alert type="error">{error}</Alert>}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-lg border border-brand-warm/50 shadow-2xs">
          <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">Gross Revenue</span>
          <h3 className="text-3xl font-serif font-semibold text-brand-gold mt-4">
            £{totalRevenue.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </h3>
          <p className="text-[10px] text-text-muted mt-1">From paid &amp; delivered orders</p>
        </div>

        <div className="bg-white p-6 rounded-lg border border-brand-warm/50 shadow-2xs">
          <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">Open Orders</span>
          <h3 className="text-3xl font-serif font-semibold text-text-main mt-4">{openOrders}</h3>
          <p className="text-[10px] text-text-muted mt-1">Pending or in preparation</p>
        </div>

        <div className="bg-white p-6 rounded-lg border border-brand-warm/50 shadow-2xs">
          <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">Active Branches</span>
          <h3 className="text-3xl font-serif font-semibold text-text-main mt-4">{branches.length}</h3>
          <p className="text-[10px] text-text-muted mt-1">Registered locations</p>
        </div>
      </div>

      {isGlobalManager && analytics && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="bg-white p-6 rounded-lg border border-brand-warm/50 shadow-2xs">
            <h4 className="text-sm font-serif font-semibold text-text-main">Revenue — Last 7 Days</h4>
            <p className="text-[10px] text-text-muted mt-0.5 mb-4">Paid, served and delivered orders per day (£)</p>
            {trendData.length ? (
              <BarChart data={trendData} color="#c19a5b" />
            ) : (
              <p className="text-sm text-text-muted py-10 text-center">No revenue recorded in the last 7 days.</p>
            )}
          </div>

          <div className="bg-white p-6 rounded-lg border border-brand-warm/50 shadow-2xs">
            <h4 className="text-sm font-serif font-semibold text-text-main">Revenue by Branch</h4>
            <p className="text-[10px] text-text-muted mt-0.5 mb-4">All-time revenue per location (£)</p>
            {branchData.length ? (
              <BarChart data={branchData} color="#8d4a3b" />
            ) : (
              <p className="text-sm text-text-muted py-10 text-center">No branch revenue data.</p>
            )}
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg border border-brand-warm/50 shadow-2xs overflow-hidden">
        <div className="p-5 border-b border-brand-warm/30 bg-bg-nude-sidebar/30">
          <h4 className="text-sm font-serif font-semibold text-text-main">Recent Orders</h4>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-bg-nude-sidebar/80 text-text-muted text-[11px] font-bold uppercase tracking-wider border-b border-brand-warm/30">
                <th className="px-6 py-3.5">Order ID</th>
                <th className="px-6 py-3.5">Branch</th>
                <th className="px-6 py-3.5">Total</th>
                <th className="px-6 py-3.5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-warm/20 text-xs text-text-main">
              {recent.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-text-muted">
                    No recent orders returned.
                  </td>
                </tr>
              ) : (
                recent.map((order) => (
                  <tr key={order.id} className="hover:bg-bg-nude-canvas/30 transition-colors">
                    <td className="px-6 py-4 font-mono font-bold text-brand-gold">{order.id.slice(0, 8)}</td>
                    <td className="px-6 py-4 font-medium">{order.branch?.name ?? order.branchId.slice(0, 8)}</td>
                    <td className="px-6 py-4 font-semibold">£{Number(order.totalPrice).toFixed(2)}</td>
                    <td className="px-6 py-4 text-right">
                      <span className={`inline-flex items-center px-2 py-0.5 text-[10px] font-bold rounded border ${
                        order.status === 'PAID' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' :
                        order.status === 'PENDING' ? 'bg-amber-50 text-amber-700 border-amber-100' :
                        order.status === 'PREPARING' ? 'bg-blue-50 text-blue-700 border-blue-100' :
                        'bg-gray-50 text-gray-600 border-gray-100'
                      }`}>
                        {order.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
