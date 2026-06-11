import { useCallback, useEffect, useRef, useState } from 'react';
import useApi from '../hooks/useApi';
import { useToast } from '../context/ToastContext';
import Alert from '../components/Alert';
import LoadingSpinner from '../components/LoadingSpinner';

const REFRESH_INTERVAL = 30_000;

interface ChefOrderItem {
  id: string;
  menuItemId: string;
  quantity: number;
  menuItem?: { name: string };
}

interface ChefOrder {
  id: string;
  status: string;
  type: string;
  tableNumber: number | null;
  items: ChefOrderItem[];
  createdAt: string;
}

interface LowStockItem {
  id: string;
  itemName: string;
  quantity: number;
  lowStockAlertAt: number;
  unit: string;
}

export default function ChefPage() {
  const api = useApi();
  const toast = useToast();
  const [orders, setOrders] = useState<ChefOrder[]>([]);
  const [lowStock, setLowStock] = useState<LowStockItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyOrderId, setBusyOrderId] = useState('');
  const [elapsed, setElapsed] = useState(0);
  const mountedRef = useRef(true);

  const loadData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [ordersRes, stockRes] = await Promise.all([
        api.get<ChefOrder[]>('/api/chef/orders'),
        api.get<LowStockItem[]>('/api/chef/low-stock'),
      ]);
      if (!mountedRef.current) return;
      setOrders(ordersRes.data);
      setLowStock(stockRes.data);
      setElapsed(0);
      if (silent) toast.info('Kitchen queue refreshed.');
    } catch {
      if (mountedRef.current) setError('Unable to load kitchen data.');
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, [api, toast]);

  useEffect(() => {
    mountedRef.current = true;
    void loadData();
    const refresh = setInterval(() => void loadData(true), REFRESH_INTERVAL);
    const tick = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => { mountedRef.current = false; clearInterval(refresh); clearInterval(tick); };
  }, [loadData]);

  async function updateStatus(orderId: string, action: 'preparing' | 'ready') {
    setBusyOrderId(orderId);
    try {
      await api.put(`/api/chef/orders/${orderId}/${action}`);
      const newStatus = action === 'preparing' ? 'PREPARING' : 'READY';
      setOrders((prev) => prev.map((o) => o.id === orderId ? { ...o, status: newStatus } : o));
      toast.success(action === 'preparing' ? 'Order marked as preparing.' : 'Order marked ready for pickup.');
    } catch {
      toast.error('Unable to update order status.');
    } finally {
      setBusyOrderId('');
    }
  }

  if (loading) return <LoadingSpinner label="Loading kitchen display..." />;

  const waiting   = orders.filter((o) => o.status === 'CONFIRMED').length;
  const preparing = orders.filter((o) => o.status === 'PREPARING').length;
  const ready     = orders.filter((o) => o.status === 'READY').length;

  const statusStyle: Record<string, string> = {
    PENDING:   'bg-amber-50 text-amber-700 border-amber-200',
    CONFIRMED: 'bg-amber-50 text-amber-700 border-amber-200',
    PREPARING: 'bg-blue-50 text-blue-700 border-blue-200',
    READY:     'bg-green-50 text-green-700 border-green-200',
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-brand-warm/40 pb-5">
        <div>
          <h2 className="text-3xl text-text-main font-serif font-semibold tracking-tight">Kitchen Display</h2>
          <p className="text-xs text-text-muted mt-1">Live order queue — manage preparation workflow.</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 text-[10px] text-text-muted">
            <span className="pulse-dot" />
            {elapsed < 5 ? 'Just updated' : `${elapsed}s ago`}
          </span>
          <button
            type="button"
            onClick={() => void loadData()}
            className="px-4 py-2 rounded-lg border border-brand-warm text-xs font-semibold uppercase tracking-wide text-text-main hover:bg-bg-nude-canvas"
          >
            Refresh
          </button>
        </div>
      </div>

      {error && <Alert type="error">{error}</Alert>}

      {/* Stats summary */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Orders Waiting',   value: waiting,   color: 'text-amber-600' },
          { label: 'In Preparation',   value: preparing, color: 'text-blue-600' },
          { label: 'Ready for Pickup', value: ready,     color: 'text-green-600' },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl border border-brand-warm/40 bg-white p-4 shadow-sm text-center">
            <p className={`text-3xl font-serif font-bold ${s.color}`}>{s.value}</p>
            <p className="text-[10px] uppercase tracking-wider text-text-muted mt-1 font-bold">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Low stock alerts */}
      {lowStock.length > 0 && (
        <div className="rounded-3xl border border-red-200 bg-red-50/40 p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-red-700 mb-3">Low Stock Alert</p>
          <div className="flex flex-wrap gap-2">
            {lowStock.map((item) => (
              <span key={item.id} className="px-3 py-1 rounded-full border border-red-200 bg-white text-xs font-semibold text-red-700">
                {item.itemName} — {item.quantity} {item.unit} left
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Order cards */}
      <div className="grid gap-4">
        {orders.length === 0 ? (
          <div className="rounded-lg border border-brand-warm/50 bg-white p-6 text-center text-text-muted">
            No active kitchen orders.
          </div>
        ) : (
          orders
            .filter((o) => o.status !== 'READY')
            .concat(orders.filter((o) => o.status === 'READY'))
            .map((order) => (
              <article key={order.id} className={`rounded-3xl border-2 bg-white p-5 shadow-sm ${statusStyle[order.status] ?? 'border-brand-warm/40'}`}>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs text-text-muted uppercase tracking-[0.28em] font-semibold">
                      Order #{order.id.slice(0, 8)}
                      {order.tableNumber ? ` · Table ${order.tableNumber}` : ''}
                      {order.type === 'DELIVERY' ? ' · Delivery' : ''}
                    </p>
                    <p className="mt-1 text-xs text-text-muted">
                      {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                  <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider border ${statusStyle[order.status] ?? ''}`}>
                    {order.status}
                  </span>
                </div>

                <ul className="mt-4 space-y-1.5">
                  {order.items.map((item) => (
                    <li key={item.id} className="flex items-center gap-2 text-sm">
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-brand-warm/60 text-[10px] font-bold text-text-main shrink-0">
                        {item.quantity}
                      </span>
                      <span className="font-medium text-text-main">{item.menuItem?.name ?? item.menuItemId}</span>
                    </li>
                  ))}
                </ul>

                {order.status !== 'READY' && (
                  <div className="mt-4 flex flex-wrap gap-2 pt-3 border-t border-brand-warm/20">
                    {order.status === 'CONFIRMED' && (
                      <button
                        type="button"
                        disabled={busyOrderId === order.id}
                        onClick={() => void updateStatus(order.id, 'preparing')}
                        className="px-4 py-2 rounded-lg border border-blue-300 text-blue-700 text-[11px] font-semibold uppercase tracking-wide hover:bg-blue-50 disabled:opacity-50"
                      >
                        Start Preparing
                      </button>
                    )}
                    {order.status === 'PREPARING' && (
                      <button
                        type="button"
                        disabled={busyOrderId === order.id}
                        onClick={() => void updateStatus(order.id, 'ready')}
                        className="px-4 py-2 rounded-lg bg-brand-gold text-white text-[11px] font-semibold uppercase tracking-wide hover:bg-[#b08e4f] disabled:opacity-50"
                      >
                        Mark Ready
                      </button>
                    )}
                  </div>
                )}
              </article>
            ))
        )}
      </div>
    </div>
  );
}
