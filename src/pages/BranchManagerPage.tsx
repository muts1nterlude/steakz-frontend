import { useEffect, useState } from 'react';
import useApi from '../hooks/useApi';
import Alert from '../components/Alert';
import LoadingSpinner from '../components/LoadingSpinner';
import { useCountUp, useCountUpDecimal } from '../hooks/useCountUp';

interface DashboardStats {
  ordersToday: number;
  revenueToday: number;
  totalRevenue: number;
  reservationsToday: number;
  waitingList: number;
  deliveriesTotal: number;
  deliveriesCompleted: number;
  staffCount: number;
  staff: { id: string; name: string; role: string; email: string }[];
}

interface InventoryItem {
  id: string;
  itemName: string;
  quantity: number;
  lowStockAlertAt: number;
}

interface Order {
  id: string;
  status: string;
  type: string;
  totalPrice: number;
  customer_name: string | null;
  tableNumber: number | null;
  createdAt: string;
}

export default function BranchManagerPage() {
  const api = useApi();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Animated counters — called unconditionally before any return
  const animatedOrdersToday    = useCountUp(stats?.ordersToday ?? 0);
  const animatedRevenueToday   = useCountUpDecimal(stats?.revenueToday ?? 0);
  const animatedReservations   = useCountUp(stats?.reservationsToday ?? 0);
  const animatedDelivCompleted = useCountUp(stats?.deliveriesCompleted ?? 0);
  const animatedDelivTotal     = useCountUp(stats?.deliveriesTotal ?? 0);

  useEffect(() => {
    let mounted = true;

    async function load() {
      try {
        setLoading(true);
        setError('');
        const [dashRes, invRes, ordersRes] = await Promise.all([
          api.get<DashboardStats>('/api/manager/dashboard'),
          api.get<InventoryItem[]>('/api/manager/inventory'),
          api.get<Order[]>('/api/manager/orders'),
        ]);
        if (!mounted) return;
        setStats(dashRes.data);
        setInventory(invRes.data);
        setOrders(ordersRes.data.slice(0, 10));
      } catch {
        if (mounted) setError('Unable to load branch manager data.');
      } finally {
        if (mounted) setLoading(false);
      }
    }

    void load();
    return () => { mounted = false; };
  }, [api]);

  if (loading) return <LoadingSpinner label="Loading branch dashboard..." />;

  const lowStock = inventory.filter((i) => i.quantity <= i.lowStockAlertAt);

  const statusColor: Record<string, string> = {
    PENDING:  'bg-amber-50 text-amber-700 border-amber-100',
    PREPARING:'bg-blue-50 text-blue-700 border-blue-100',
    READY:    'bg-indigo-50 text-indigo-700 border-indigo-100',
    DELIVERED:'bg-emerald-50 text-emerald-700 border-emerald-100',
    PAID:     'bg-green-50 text-green-700 border-green-100',
    CANCELLED:'bg-gray-50 text-gray-500 border-gray-100',
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-brand-warm/40 pb-5">
        <h2 className="text-3xl text-text-main font-serif font-semibold tracking-tight">Branch Dashboard</h2>
        <p className="text-xs text-text-muted mt-1">Daily overview for your branch operations.</p>
      </div>

      {error && <Alert type="error">{error}</Alert>}

      {/* Stats row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Orders Today',        value: animatedOrdersToday,                           sub: 'Placed since midnight' },
          { label: 'Revenue Today',       value: `R${animatedRevenueToday}`,                    sub: 'From paid/delivered orders' },
          { label: 'Reservations Today',  value: animatedReservations,                          sub: `${stats?.waitingList ?? 0} on waiting list` },
          { label: 'Deliveries',          value: `${animatedDelivCompleted}/${animatedDelivTotal}`, sub: 'Completed / total' },
        ].map((s) => (
          <div key={s.label} className="rounded-3xl border border-brand-warm/40 bg-white p-5 shadow-sm">
            <p className="text-[10px] uppercase tracking-[0.28em] text-text-muted font-bold">{s.label}</p>
            <p className="mt-3 text-2xl font-serif font-semibold text-text-main">{s.value}</p>
            <p className="text-xs text-text-muted mt-1">{s.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Low Stock Alerts */}
        <div className="rounded-3xl border border-brand-warm/40 bg-white p-5 shadow-sm">
          <h3 className="text-base font-semibold text-text-main">
            Inventory Alerts
            {lowStock.length > 0 && (
              <span className="ml-2 text-xs font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded-full border border-red-100">
                {lowStock.length} low
              </span>
            )}
          </h3>
          <div className="mt-4 space-y-2">
            {lowStock.length === 0 ? (
              <p className="text-sm text-text-muted">All inventory levels are healthy.</p>
            ) : (
              lowStock.map((item) => (
                <div key={item.id} className="flex items-center justify-between rounded-xl border border-red-100 bg-red-50/50 px-3 py-2">
                  <p className="text-sm font-semibold text-text-main">{item.itemName}</p>
                  <p className="text-xs text-red-600 font-bold">{item.quantity} left (alert: {item.lowStockAlertAt})</p>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Staff on duty */}
        <div className="rounded-3xl border border-brand-warm/40 bg-white p-5 shadow-sm">
          <h3 className="text-base font-semibold text-text-main">
            Staff on Duty
            <span className="ml-2 text-xs text-text-muted font-normal">({stats?.staffCount ?? 0} active)</span>
          </h3>
          <div className="mt-4 space-y-2 max-h-48 overflow-y-auto">
            {(stats?.staff ?? []).length === 0 ? (
              <p className="text-sm text-text-muted">No staff records found.</p>
            ) : (
              (stats?.staff ?? []).map((s) => (
                <div key={s.id} className="flex items-center justify-between text-sm">
                  <span className="font-medium text-text-main">{s.name}</span>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-brand-gold bg-brand-gold/10 px-2 py-0.5 rounded">
                    {s.role.replace(/_/g, ' ')}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recent Orders */}
      <div className="rounded-3xl border border-brand-warm/40 bg-white p-5 shadow-sm">
        <h3 className="text-base font-semibold text-text-main mb-4">Recent Orders</h3>
        {orders.length === 0 ? (
          <p className="text-sm text-text-muted">No orders yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="text-[10px] uppercase tracking-wider text-text-muted border-b border-brand-warm/30">
                  <th className="pb-2 pr-4">Order</th>
                  <th className="pb-2 pr-4">Type</th>
                  <th className="pb-2 pr-4">Guest</th>
                  <th className="pb-2 pr-4">Total</th>
                  <th className="pb-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-warm/20">
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-bg-nude-canvas/30">
                    <td className="py-2 pr-4 font-mono text-xs text-brand-gold font-bold">{o.id.slice(0, 8)}</td>
                    <td className="py-2 pr-4 text-xs">{o.type}</td>
                    <td className="py-2 pr-4 text-xs">{o.customer_name ?? (o.tableNumber ? `Table ${o.tableNumber}` : '—')}</td>
                    <td className="py-2 pr-4 font-semibold">£{Number(o.totalPrice).toFixed(2)}</td>
                    <td className="py-2">
                      <span className={`inline-block px-2 py-0.5 text-[10px] font-bold rounded border ${statusColor[o.status] ?? 'bg-gray-50 text-gray-600 border-gray-100'}`}>
                        {o.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
