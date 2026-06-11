import { useCallback, useEffect, useRef, useState } from 'react';
import useApi from '../hooks/useApi';
import Alert from '../components/Alert';
import LoadingSpinner from '../components/LoadingSpinner';
import { useCountUp } from '../hooks/useCountUp';

const REFRESH_INTERVAL = 30_000;

interface ReservationRecord {
  id: string;
  guestName?: string;
  customer?: { name: string };
  tableNumber: string | number | null;
  reservationTime: string;
  guestsCount: number;
  status: string;
}

interface HostOrderItem {
  id: string;
  quantity: number;
  menuItem?: { name: string };
}

interface HostOrder {
  id: string;
  customer_name: string | null;
  tableNumber: number | null;
  status: string;
  type: string;
  items: HostOrderItem[];
  createdAt: string;
}

type HostQueueItem =
  | {
      kind: 'reservation';
      id: string;
      guestName: string;
      tableNumber: string | number | null;
      reservationTime: string;
      guestsCount: number;
      status: string;
    }
  | {
      kind: 'order';
      id: string;
      customer_name: string | null;
      tableNumber: number | null;
      status: string;
      type: string;
      items: HostOrderItem[];
      createdAt: string;
    };

export default function HostPage() {
  const api = useApi();
  const [reservations, setReservations] = useState<ReservationRecord[]>([]);
  const [orders, setOrders] = useState<HostOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [busy, setBusy] = useState('');
  const [elapsed, setElapsed] = useState(0);
  const mountedRef = useRef(true);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      setError('');
      const [reservationsRes, ordersRes] = await Promise.all([
        api.get<ReservationRecord[]>('/api/reservations'),
        api.get<HostOrder[]>('/api/orders'),
      ]);
      if (!mountedRef.current) return;
      setReservations(reservationsRes.data);
      setOrders(ordersRes.data.filter((order) => (order.type !== 'DELIVERY' && order.status === 'PENDING') || (order.type === 'DELIVERY' && order.status === 'PAID')));
      setElapsed(0);
    } catch {
      if (mountedRef.current) setError('Unable to load front-of-house queue.');
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    mountedRef.current = true;
    void load();
    const refresh = setInterval(() => void load(true), REFRESH_INTERVAL);
    const tick = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => {
      mountedRef.current = false;
      clearInterval(refresh);
      clearInterval(tick);
    };
  }, [load]);

  async function updateReservationStatus(id: string, status: string) {
    setBusy(`reservation:${id}`);
    setStatusMessage('');
    setError('');
    try {
      await api.patch(`/api/reservations/${id}/status`, { status });
      setReservations((prev) => {
        if (status === 'ARRIVED') {
          return prev.filter((r) => r.id !== id);
        }
        return prev.map((r) => (r.id === id ? { ...r, status } : r));
      });
      setStatusMessage(`Reservation updated to ${status}.`);
    } catch {
      setError('Could not update reservation status.');
    } finally {
      setBusy('');
    }
  }

  async function approveOrder(id: string) {
    const orderToApprove = orders.find(o => o.id === id);
    setBusy(`order:${id}`);
    setStatusMessage('');
    setError('');
    try {
      await api.put(`/api/orders/${id}/status`, { status: 'CONFIRMED' });
      setOrders((prev) => prev.filter((order) => order.id !== id));
      if (orderToApprove?.type === 'DELIVERY') {
        setStatusMessage('Delivery order confirmed and sent to kitchen.');
      } else {
        setStatusMessage('Dine-in order approved and sent to kitchen.');
      }
    } catch {
      setError('Could not approve order.');
    } finally {
      setBusy('');
    }
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  // Queue shows today's AND future reservations so the host can confirm bookings in advance
  const upcomingReservations = reservations.filter((r) => new Date(r.reservationTime) >= today);
  const todaysReservations = upcomingReservations.filter((r) => new Date(r.reservationTime) < tomorrow);

  const queueItems: HostQueueItem[] = [
    ...upcomingReservations
      .filter((r) => r.status !== 'CANCELLED')
      .map((reservation) => ({
        kind: 'reservation' as const,
        id: reservation.id,
        guestName: reservation.guestName ?? reservation.customer?.name ?? 'Guest',
        tableNumber: reservation.tableNumber,
        reservationTime: reservation.reservationTime,
        guestsCount: reservation.guestsCount,
        status: reservation.status,
      })),
    ...orders.map((order) => ({
      kind: 'order' as const,
      ...order,
    })),
  ].sort((a, b) => {
    const aTime = new Date(a.kind === 'reservation' ? a.reservationTime : a.createdAt).getTime();
    const bTime = new Date(b.kind === 'reservation' ? b.reservationTime : b.createdAt).getTime();
    return aTime - bTime;
  });

  const reservationsToday = todaysReservations.length;
  const waitingList = todaysReservations.filter((r) => r.status === 'PENDING').length;
  const confirmed = todaysReservations.filter((r) => r.status === 'CONFIRMED').length;
  const pendingOrders = orders.length;
  const queueLength = queueItems.length;

  const animatedToday = useCountUp(reservationsToday);
  const animatedWaiting = useCountUp(waitingList);
  const animatedConfirmed = useCountUp(confirmed);
  const animatedOrders = useCountUp(pendingOrders);
  const animatedQueue = useCountUp(queueLength);

  if (loading) return <LoadingSpinner label="Loading front-of-house queue..." />;

  const statusColors: Record<string, string> = {
    CONFIRMED: 'bg-green-100 text-green-700',
    PENDING: 'bg-amber-100 text-amber-700',
    CANCELLED: 'bg-red-100 text-red-700',
    ARRIVED: 'bg-blue-100 text-blue-700',
    PREPARING: 'bg-indigo-100 text-indigo-700',
  };

  function reservationName(reservation: ReservationRecord) {
    return reservation.guestName ?? reservation.customer?.name ?? 'Guest';
  }

  function orderName(order: HostOrder) {
    if (order.tableNumber) return `Table ${order.tableNumber}`;
    if (order.customer_name) return order.customer_name;
    return `Order #${order.id.slice(0, 8)}`;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-brand-warm/40 pb-5">
        <div>
          <h2 className="text-3xl text-text-main font-serif font-semibold tracking-tight">Front of House</h2>
          <p className="text-xs text-text-muted mt-1">Confirm reservations and approve dine-in food orders for kitchen.</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 text-[10px] text-text-muted">
            <span className="pulse-dot" />
            {elapsed < 5 ? 'Just updated' : `${elapsed}s ago`}
          </span>
          <button
            type="button"
            onClick={() => void load()}
            className="px-4 py-2 rounded-lg border border-brand-warm text-xs font-semibold uppercase tracking-wide text-text-main hover:bg-bg-nude-canvas"
          >
            Refresh
          </button>
        </div>
      </div>

      {error && <Alert type="error">{error}</Alert>}
      {statusMessage && <Alert type="success">{statusMessage}</Alert>}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Reservations Today', value: animatedToday, color: 'text-brand-gold' },
          { label: 'Upcoming Queue', value: animatedQueue, color: 'text-indigo-600' },
          { label: 'Confirmed', value: animatedConfirmed, color: 'text-green-600' },
          { label: 'Orders To Approve', value: animatedOrders, color: 'text-blue-600' },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl border border-brand-warm/40 bg-white p-4 shadow-sm text-center">
            <p className={`text-3xl font-serif font-bold ${s.color}`}>{s.value}</p>
            <p className="text-[10px] uppercase tracking-wider text-text-muted mt-1 font-bold">{s.label}</p>
          </div>
        ))}
      </div>

      <section className="space-y-3">
        <h3 className="text-sm font-bold uppercase tracking-wider text-text-muted">Front of House Queue</h3>
        {queueItems.length === 0 ? (
          <div className="rounded-3xl border border-brand-warm/40 bg-white p-6 text-center text-text-muted">
            No reservations or dine-in orders are awaiting action.
          </div>
        ) : (
          <div className="grid gap-4">
            {queueItems.map((item) => {
              if (item.kind === 'order') {
                return (
                  <article key={item.id} className="rounded-3xl border-2 border-amber-200 bg-white p-5 shadow-sm">
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3">
                      <div>
                        <h4 className="font-semibold text-text-main">{orderName(item)}</h4>
                        <p className="text-xs text-text-muted uppercase tracking-[0.28em]">Order #{item.id.slice(0, 8)}</p>
                        <p className="text-xs text-text-muted mt-1">
                          {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                      <span className="text-xs font-bold uppercase px-2 py-1 rounded bg-amber-100 text-amber-700">
                        Awaiting Approval
                      </span>
                    </div>

                    <ul className="mt-4 space-y-1.5 border-t border-brand-warm/20 pt-4">
                      {item.items.map((menuItem) => (
                        <li key={menuItem.id} className="text-sm text-text-main flex items-center gap-2">
                          <span className="font-bold">{menuItem.quantity}x</span>
                          <span>{menuItem.menuItem?.name ?? 'Menu item'}</span>
                        </li>
                      ))}
                    </ul>

                    <button
                      type="button"
                      disabled={busy === `order:${item.id}`}
                      onClick={() => void approveOrder(item.id)}
                      className="mt-4 px-4 py-2 rounded-lg bg-green-600 text-white text-[11px] font-semibold uppercase tracking-wide hover:bg-green-700 disabled:opacity-50"
                    >
                      {busy === `order:${item.id}` ? 'Approving...' : 'Approve And Send To Kitchen'}
                    </button>
                  </article>
                );
              }

              return (
                <div key={item.id} className="rounded-3xl border border-brand-warm/40 bg-white p-5 shadow-sm">
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
                    <div>
                      <h4 className="font-semibold text-text-main">{item.guestName}</h4>
                      <p className="text-xs text-text-muted uppercase tracking-[0.28em]">Reservation #{item.id.slice(0, 8)}</p>
                      <p className="text-xs text-text-muted mt-1">
                        {new Date(item.reservationTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                    <span className={`text-xs font-bold uppercase px-2 py-1 rounded ${statusColors[item.status] ?? 'bg-gray-100 text-gray-600'}`}>
                      {item.status}
                    </span>
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-3 text-sm border-t border-brand-warm/20 pt-4">
                    <div>
                      <p className="text-text-muted text-[10px] uppercase tracking-[0.28em] font-bold">Table</p>
                      <p className="font-semibold mt-1">{item.tableNumber || '-'}</p>
                    </div>
                    <div>
                      <p className="text-text-muted text-[10px] uppercase tracking-[0.28em] font-bold">Guests</p>
                      <p className="font-semibold mt-1">{item.guestsCount}</p>
                    </div>
                    <div>
                      <p className="text-text-muted text-[10px] uppercase tracking-[0.28em] font-bold">Scheduled</p>
                      <p className="font-semibold mt-1">{new Date(item.reservationTime).toLocaleString()}</p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2 pt-3 border-t border-brand-warm/20">
                    <button
                      type="button"
                      disabled={busy === `reservation:${item.id}` || item.status === 'CONFIRMED'}
                      onClick={() => void updateReservationStatus(item.id, 'CONFIRMED')}
                      className="px-3 py-1.5 rounded-lg bg-green-600 text-white text-[10px] font-bold uppercase tracking-wider hover:bg-green-700 disabled:opacity-50"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      disabled={busy === `reservation:${item.id}` || item.status === 'ARRIVED'}
                      onClick={() => void updateReservationStatus(item.id, 'ARRIVED')}
                      className="px-3 py-1.5 rounded-lg bg-text-main text-white text-[10px] font-bold uppercase tracking-wider hover:bg-black disabled:opacity-50"
                    >
                      Mark Arrived
                    </button>
                    <button
                      type="button"
                      disabled={busy === `reservation:${item.id}` || item.status === 'CANCELLED'}
                      onClick={() => void updateReservationStatus(item.id, 'CANCELLED')}
                      className="px-3 py-1.5 rounded-lg border border-brand-red text-brand-red text-[10px] font-bold uppercase tracking-wider hover:bg-red-50 disabled:opacity-50"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
