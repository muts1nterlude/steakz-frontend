import { useCallback, useEffect, useRef, useState } from 'react';
import useApi from '../hooks/useApi';
import { useToast } from '../context/ToastContext';
import Alert from '../components/Alert';
import LoadingSpinner from '../components/LoadingSpinner';

const REFRESH_INTERVAL = 30_000;

interface OrderItem {
  id: string;
  quantity: number;
  menuItem?: { name: string };
}

interface WaiterOrder {
  id: string;
  status: string;
  type: string;
  tableNumber: number | null;
  totalPrice: number;
  customer_name: string | null;
  items: OrderItem[];
  createdAt: string;
}

export default function WaiterPage() {
  const api = useApi();
  const toast = useToast();
  const [orders, setOrders] = useState<WaiterOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submittingId, setSubmittingId] = useState('');
  const [elapsed, setElapsed] = useState(0);
  const mountedRef = useRef(true);

  const loadData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const response = await api.get<WaiterOrder[]>('/api/waiter/orders');
      if (!mountedRef.current) return;
      setOrders(response.data);
      setElapsed(0);
    } catch {
      if (mountedRef.current) setError('Could not load active orders.');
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

  async function markServed(orderId: string) {
    setSubmittingId(orderId);
    try {
      await api.put(`/api/waiter/orders/${orderId}/served`);
      setOrders((prev) => prev.filter((o) => o.id !== orderId));
      toast.success('Order marked as served.');
    } catch {
      toast.error('Unable to mark order as served.');
    } finally {
      setSubmittingId('');
    }
  }

  if (loading) return <LoadingSpinner label="Loading active orders..." />;

  const preparing = orders.filter((o) => o.status === 'PREPARING');
  const ready     = orders.filter((o) => o.status === 'READY');

  const statusStyle: Record<string, { badge: string; card: string; label: string }> = {
    PREPARING: { badge: 'bg-blue-100 text-blue-700',    card: 'border-blue-200',   label: 'In Kitchen' },
    READY:     { badge: 'bg-green-100 text-green-700',  card: 'border-green-300',  label: 'Ready to Serve' },
  };

  function tableLabel(order: WaiterOrder) {
    if (order.tableNumber) return `Table ${order.tableNumber}`;
    if (order.customer_name) return order.customer_name;
    return `Order #${order.id.slice(0, 6)}`;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-brand-warm/40 pb-5">
        <div>
          <h2 className="text-3xl text-text-main font-serif font-semibold tracking-tight">Tableside Service</h2>
          <p className="text-xs text-text-muted mt-1">Active orders across all tables — serve READY orders.</p>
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

      {/* Quick status board */}
      <div className="grid grid-cols-2 gap-3">
        {[
          { label: 'In Kitchen',     count: preparing.length, color: 'text-blue-600' },
          { label: 'Ready to Serve', count: ready.length,     color: 'text-green-600' },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl border border-brand-warm/40 bg-white p-4 text-center shadow-sm">
            <p className={`text-2xl font-serif font-bold ${s.color}`}>{s.count}</p>
            <p className="text-[10px] uppercase tracking-wider text-text-muted mt-1 font-bold">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Ready orders */}
      {ready.length > 0 && (
        <section>
          <h3 className="text-sm font-bold uppercase tracking-wider text-green-700 mb-3">Ready to Serve</h3>
          <div className="grid gap-3">
            {ready.map((order) => (
              <div key={order.id} className="rounded-3xl border-2 border-green-300 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-text-main text-base">{tableLabel(order)}</p>
                    <p className="text-xs text-text-muted mt-0.5">{order.type} · {order.items.length} item(s)</p>
                  </div>
                  <span className="px-2 py-1 rounded text-[10px] font-bold bg-green-100 text-green-700">READY</span>
                </div>
                <ul className="mt-3 space-y-1">
                  {order.items.map((item) => (
                    <li key={item.id} className="text-xs text-text-main flex items-center gap-1.5">
                      <span className="font-bold">{item.quantity}×</span> {item.menuItem?.name ?? '—'}
                    </li>
                  ))}
                </ul>
                <button type="button" disabled={submittingId === order.id}
                  onClick={() => void markServed(order.id)}
                  className="mt-4 px-4 py-2 rounded-lg bg-brand-gold text-white text-xs font-semibold uppercase tracking-wider hover:bg-[#b08e4f] disabled:opacity-50">
                  {submittingId === order.id ? 'Updating...' : 'Mark Served'}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Active orders */}
      {preparing.length > 0 && (
        <section>
          <h3 className="text-sm font-bold uppercase tracking-wider text-text-muted mb-3">Active Orders</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {preparing.map((order) => {
              const style: { badge: string; card: string; label: string } = statusStyle[order.status] ?? { badge: 'bg-gray-100 text-gray-600', card: 'border-brand-warm/40', label: order.status };
              return (
                <div key={order.id} className={`rounded-3xl border-2 ${style.card} bg-white p-4 shadow-sm`}>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <p className="font-semibold text-text-main">{tableLabel(order)}</p>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${style.badge}`}>{style.label}</span>
                  </div>
                  <p className="text-xs text-text-muted">{order.type} · {order.items.length} item(s)</p>
                  <p className="text-[10px] text-text-muted mt-1">
                    {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {orders.length === 0 && (
        <div className="rounded-3xl border border-brand-warm/40 bg-white p-8 text-center text-text-muted">
          No active orders at this time.
        </div>
      )}
    </div>
  );
}
