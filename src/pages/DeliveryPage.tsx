import { useCallback, useEffect, useRef, useState } from 'react';
import useApi from '../hooks/useApi';
import { useToast } from '../context/ToastContext';
import Alert from '../components/Alert';
import LoadingSpinner from '../components/LoadingSpinner';

const REFRESH_INTERVAL = 30_000;

interface DeliveryRecord {
  id: string;
  delivery_status: string;
  order: {
    id: string;
    totalPrice: number;
    customer_name: string | null;
    deliveryAddress: string | null;
    items: { id: string; quantity: number; menuItem?: { name: string } }[];
  };
}

export default function DeliveryPage() {
  const api = useApi();
  const toast = useToast();
  const [deliveries, setDeliveries] = useState<DeliveryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeId, setActiveId] = useState('');
  const [elapsed, setElapsed] = useState(0);
  const mountedRef = useRef(true);

  const loadData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const response = await api.get<DeliveryRecord[]>('/api/delivery/orders');
      if (!mountedRef.current) return;
      setDeliveries(response.data);
      setElapsed(0);
    } catch {
      if (mountedRef.current) setError('Unable to load delivery orders.');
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

  async function markDelivered(deliveryId: string) {
    setActiveId(deliveryId);
    try {
      await api.put(`/api/delivery/orders/${deliveryId}/delivered`);
      setDeliveries((prev) => prev.filter((d) => d.id !== deliveryId));
      toast.success('Delivery confirmed.');
    } catch {
      toast.error('Unable to mark delivery as complete.');
    } finally {
      setActiveId('');
    }
  }

  if (loading) return <LoadingSpinner label="Loading delivery queue..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-brand-warm/40 pb-5">
        <div>
          <h2 className="text-3xl text-text-main font-serif font-semibold tracking-tight">Delivery Logistics</h2>
          <p className="text-xs text-text-muted mt-1">Your assigned deliveries — confirm when dropped off.</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold text-text-main">{deliveries.length} pending</span>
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

      <div className="grid gap-4">
        {deliveries.length === 0 ? (
          <div className="rounded-3xl border border-brand-warm/40 bg-white p-8 text-center text-text-muted">
            No delivery orders assigned to you.
          </div>
        ) : (
          deliveries.map((delivery) => (
            <div key={delivery.id} className="rounded-3xl border border-brand-warm/40 bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <p className="font-semibold text-text-main">
                    {delivery.order.customer_name ?? `Order #${delivery.order.id.slice(0, 8)}`}
                  </p>
                  {delivery.order.deliveryAddress ? (
                    <p className="text-sm text-text-muted flex items-center gap-1">
                      📍 {delivery.order.deliveryAddress}
                    </p>
                  ) : (
                    <p className="text-xs text-text-muted italic">No delivery address provided</p>
                  )}
                </div>
                <span className="text-[10px] font-bold uppercase px-2 py-1 rounded bg-amber-100 text-amber-700 shrink-0">
                  {delivery.delivery_status}
                </span>
              </div>

              <ul className="mt-4 space-y-1 border-t border-brand-warm/20 pt-3">
                {delivery.order.items.map((item) => (
                  <li key={item.id} className="text-xs text-text-main flex items-center gap-1.5">
                    <span className="font-bold">{item.quantity}×</span>
                    {item.menuItem?.name ?? '—'}
                  </li>
                ))}
              </ul>

              <div className="mt-4 flex items-center justify-between gap-4">
                <p className="text-lg font-semibold text-text-main">£{Number(delivery.order.totalPrice).toFixed(2)}</p>
                <button type="button" disabled={activeId === delivery.id}
                  onClick={() => void markDelivered(delivery.id)}
                  className="px-4 py-2 rounded-lg bg-brand-gold text-white text-xs font-semibold uppercase tracking-wider hover:bg-[#b08e4f] disabled:opacity-50">
                  {activeId === delivery.id ? 'Updating...' : 'Confirm Delivered'}
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
