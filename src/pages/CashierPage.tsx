import { useCallback, useEffect, useRef, useState } from 'react';
import useApi from '../hooks/useApi';
import { useToast } from '../context/ToastContext';
import Alert from '../components/Alert';
import LoadingSpinner from '../components/LoadingSpinner';
import { useCountUpDecimal, useCountUp } from '../hooks/useCountUp';

const REFRESH_INTERVAL = 30_000;

interface CashierOrder {
  id: string;
  status: string;
  type: string;
  totalPrice: number;
  customer_name: string | null;
  tableNumber: number | null;
  createdAt: string;
  branch?: { name: string };
}

export default function CashierPage() {
  const api = useApi();
  const toast = useToast();
  const [orders, setOrders] = useState<CashierOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeOrderId, setActiveOrderId] = useState('');
  const [elapsed, setElapsed] = useState(0);
  const [revenueToday, setRevenueToday] = useState(0);
  const [pendingBills, setPendingBills] = useState(0);
  const mountedRef = useRef(true);

  // Hooks called unconditionally — animate when values change after load
  const animatedRevenue = useCountUpDecimal(revenueToday);
  const animatedPending = useCountUp(pendingBills);

  const refreshSummary = (orders: CashierOrder[]) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    setRevenueToday(
      orders.filter((o) => o.status === 'PAID' && new Date(o.createdAt) >= today)
          .reduce((sum, o) => sum + Number(o.totalPrice), 0)
    );

    setPendingBills(orders.filter((o) => o.status === 'DELIVERED' || o.status === 'SERVED').length);
  };

  const loadData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await api.get<CashierOrder[]>('/api/orders');
      if (!mountedRef.current) return;
      const data = Array.isArray(res.data) ? res.data : [];
      setOrders(data);
      setElapsed(0);
      refreshSummary(data);
    } catch {
      if (mountedRef.current) setError('Unable to load cashier data.');
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    mountedRef.current = true;
    void loadData();
    const refresh = setInterval(() => void loadData(true), REFRESH_INTERVAL);
    const tick = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => { mountedRef.current = false; clearInterval(refresh); clearInterval(tick); };
  }, [loadData]);

  async function markPaid(orderId: string) {
    setActiveOrderId(orderId);
    try {
      await api.put(`/api/orders/${orderId}/status`, { status: 'PAID' });
      setOrders((prev) => {
        const updated = prev.filter((o) => o.id !== orderId);
        refreshSummary(updated);
        return updated;
      });
      toast.success('Order marked as paid.');
    } catch {
      toast.error('Unable to update payment status.');
    } finally {
      setActiveOrderId('');
    }
  }

  if (loading) return <LoadingSpinner label="Loading cashier desk..." />;

  const displayOrders = orders.filter((o) => o.status !== 'PAID' && o.status !== 'CANCELLED');

  function orderLabel(o: CashierOrder) {
    if (o.tableNumber) return `Table ${o.tableNumber}`;
    if (o.customer_name) return o.customer_name;
    return `#${o.id.slice(0, 8)}`;
  }

  const statusStyle: Record<string, string> = {
    PENDING:   'bg-amber-50 text-amber-700 border-amber-100',
    PREPARING: 'bg-blue-50 text-blue-700 border-blue-100',
    READY:     'bg-indigo-50 text-indigo-700 border-indigo-100',
    DELIVERED: 'bg-orange-50 text-orange-700 border-orange-100',
    PAID:      'bg-green-50 text-green-700 border-green-100',
    CANCELLED: 'bg-gray-50 text-gray-500 border-gray-100',
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-brand-warm/40 pb-5">
        <div>
          <h2 className="text-3xl text-text-main font-serif font-semibold tracking-tight">Cashier Desk</h2>
          <p className="text-xs text-text-muted mt-1">Process payments and track daily revenue.</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 text-[10px] text-text-muted">
            <span className="pulse-dot" />
            {elapsed < 5 ? 'Just updated' : `${elapsed}s ago`}
          </span>
          <button type="button" onClick={() => void loadData()}
            className="px-4 py-2 rounded-lg border border-brand-warm text-xs font-semibold uppercase tracking-wide text-text-main hover:bg-bg-nude-canvas">
            Refresh
          </button>
        </div>
      </div>

      {error && <Alert type="error">{error}</Alert>}

      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-3xl border border-brand-warm/40 bg-white p-5 shadow-sm">
          <p className="text-[10px] uppercase tracking-[0.28em] text-text-muted font-bold">Today's Revenue</p>
          <p className="mt-3 text-3xl font-serif font-semibold text-brand-gold">£{animatedRevenue}</p>
          <p className="text-xs text-text-muted mt-1">From paid orders today</p>
        </div>
        <div className="rounded-3xl border border-brand-warm/40 bg-white p-5 shadow-sm">
          <p className="text-[10px] uppercase tracking-[0.28em] text-text-muted font-bold">Pending Bills</p>
          <p className="mt-3 text-3xl font-serif font-semibold text-orange-600">{animatedPending}</p>
          <p className="text-xs text-text-muted mt-1">Delivered — awaiting payment</p>
        </div>
      </div>

      <div className="grid gap-4">
        {displayOrders.length === 0 ? (
          <div className="rounded-3xl border border-brand-warm/40 bg-white p-6 text-center text-text-muted">No orders found.</div>
        ) : (
          displayOrders.map((order) => (
            <div key={order.id} className="rounded-3xl border border-brand-warm/40 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-text-main">{orderLabel(order)}</p>
                  <p className="text-xs text-text-muted mt-0.5">
                    {order.branch?.name ?? ''} · {order.type} · {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
                <span className={`text-[10px] font-bold uppercase px-2 py-1 rounded border ${statusStyle[order.status] ?? 'bg-gray-50 text-gray-600 border-gray-100'}`}>
                  {order.status}
                </span>
              </div>
              <div className="mt-4 flex items-center justify-between gap-4">
                <p className="text-xl font-serif font-semibold text-text-main">£{Number(order.totalPrice).toFixed(2)}</p>
                <button type="button"
                  disabled={activeOrderId === order.id || !['SERVED', 'DELIVERED'].includes(order.status)}
                  onClick={() => void markPaid(order.id)}
                  className="px-4 py-2 rounded-lg bg-brand-gold text-white text-xs font-semibold uppercase tracking-wider hover:bg-[#b08e4f] disabled:opacity-50">
                  {order.status === 'PAID' ? 'Paid' : activeOrderId === order.id ? 'Updating...' : 'Mark Paid'}
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
