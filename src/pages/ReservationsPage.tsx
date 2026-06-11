import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import useApi from '../hooks/useApi';
import { getAxiosErrorMessage } from '../api/axios';
import Alert from '../components/Alert';
import LoadingSpinner from '../components/LoadingSpinner';
import type { ReservationStatus } from '../types';

interface ReservationRecord {
  id: string;
  guestName: string;
  tableNumber: string;
  reservationTime: string;
  status: ReservationStatus;
}

export default function ReservationsPage() {
  const { user, branches } = useAuth();
  const api = useApi();
  const [reservations, setReservations] = useState<ReservationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  const [selectedBranchId, setSelectedBranchId] = useState<string>(branches[0]?.id ?? '');
  const [guestCount, setGuestCount] = useState(2);
  const [tableNumber, setTableNumber] = useState('');
  const [reservationDateTime, setReservationDateTime] = useState('');

  const isManager = user?.role === 'ADMIN' || user?.role === 'HQ_MANAGER' || user?.role === 'BRANCH_MANAGER';
  const isCustomer = user?.role === 'CUSTOMER';

  useEffect(() => {
    let mounted = true;

    async function loadReservations() {
      try {
        setLoading(true);
        setError('');
        const response = await api.get<ReservationRecord[]>('/api/reservations');
        if (mounted) setReservations(response.data);
      } catch {
        if (mounted) setError('Unable to load reservation history.');
      } finally {
        if (mounted) setLoading(false);
      }
    }

    // Customers only see the booking form — no history list to load.
    if (isCustomer) {
      setLoading(false);
      return;
    }

    void loadReservations();
    return () => {
      mounted = false;
    };
  }, [api, isCustomer]);

  useEffect(() => {
    const defaultBranch = branches?.[0];
    if (!selectedBranchId && defaultBranch) {
      setSelectedBranchId(defaultBranch.id);
    }
  }, [branches, selectedBranchId]);

  async function updateStatus(id: string, status: ReservationStatus) {
    setStatusMessage('');
    setError('');
    try {
      await api.patch(`/api/reservations/${id}/status`, { status });
      setReservations((prev) => prev.map((res) => (res.id === id ? { ...res, status } : res)));
      setStatusMessage(`Reservation ${id} updated to ${status}.`);
    } catch {
      setError('Unable to update reservation status.');
    }
  }

  async function submitReservation() {
    setError('');
    setStatusMessage('');

    if (!selectedBranchId) {
      setError('Please select a branch for your reservation.');
      return;
    }

    if (!reservationDateTime) {
      setError('Please select a reservation date and time.');
      return;
    }

    const dateTime = new Date(reservationDateTime);
    if (Number.isNaN(dateTime.getTime())) {
      setError('Please enter a valid reservation date and time.');
      return;
    }

    const minutes = dateTime.getMinutes();
    if (minutes % 30 !== 0) {
      setError('Please choose a reservation time on the hour or half hour.');
      return;
    }

    try {
      const response = await api.post<ReservationRecord>('/api/reservations', {
        branchId: selectedBranchId,
        tableNumber: tableNumber ? Number(tableNumber) : null,
        reservationTime: dateTime.toISOString(),
        timeSlot: `${String(dateTime.getHours()).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`,
        guestsCount: Number(guestCount),
      });

      setReservations((prev) => [response.data, ...prev]);
      setStatusMessage('Reservation submitted successfully.');
      setTableNumber('');
      setReservationDateTime('');
      setGuestCount(2);
    } catch (err) {
      setError(getAxiosErrorMessage(err, 'Unable to submit reservation. Please try again.'));
    }
  }

  if (loading) return <LoadingSpinner label="Loading reservation history..." />;

  return (
    <div className="space-y-6">
      <div className="border-b border-brand-warm/40 pb-5">
        <h2 className="text-3xl text-text-main font-serif font-semibold tracking-tight">
          {isCustomer ? 'Book a Table' : 'Reservations'}
        </h2>
        <p className="text-xs text-text-muted mt-1">
          {isCustomer
            ? 'Reserve your table — our host will confirm your booking by email.'
            : 'Manage and track customer reservations across the branch.'}
        </p>
      </div>

      {error && <Alert type="error">{error}</Alert>}
      {statusMessage && <Alert type="success">{statusMessage}</Alert>}

      {isCustomer && (
        <div className="rounded-3xl border border-brand-warm/40 bg-white p-6 shadow-sm mb-6">
          <h3 className="text-base font-semibold text-text-main">Book a Table</h3>
          <p className="text-xs text-text-muted mt-1">Choose your branch, party size, and reservation time.</p>

          <div className="grid gap-4 sm:grid-cols-2 mt-5">
            <label className="space-y-2 text-sm text-text-main">
              <span className="font-semibold">Branch</span>
              <select
                value={selectedBranchId}
                onChange={(e) => setSelectedBranchId(e.target.value)}
                className="w-full rounded-xl border border-brand-warm px-3 py-2 bg-bg-nude-canvas text-sm"
              >
                <option value="">Select branch</option>
                {branches.map((branch) => (
                  <option key={branch.id} value={branch.id}>{branch.city && branch.city !== branch.name ? `${branch.name} — ${branch.city}` : branch.name}</option>
                ))}
              </select>
            </label>

            <label className="space-y-2 text-sm text-text-main">
              <span className="font-semibold">Party Size</span>
              <input
                type="number"
                min={1}
                max={20}
                value={guestCount}
                onChange={(e) => setGuestCount(Number(e.target.value))}
                className="w-full rounded-xl border border-brand-warm px-3 py-2 bg-bg-nude-canvas text-sm"
              />
            </label>

            <label className="space-y-2 text-sm text-text-main">
              <span className="font-semibold">Table Number (optional)</span>
              <input
                type="number"
                min={1}
                value={tableNumber}
                onChange={(e) => setTableNumber(e.target.value)}
                className="w-full rounded-xl border border-brand-warm px-3 py-2 bg-bg-nude-canvas text-sm"
                placeholder="e.g. 12"
              />
            </label>

            <label className="space-y-2 text-sm text-text-main">
              <span className="font-semibold">Reservation Date & Time</span>
              <input
                type="datetime-local"
                step={1800}
                value={reservationDateTime}
                onChange={(e) => setReservationDateTime(e.target.value)}
                className="w-full rounded-xl border border-brand-warm px-3 py-2 bg-bg-nude-canvas text-sm"
              />
              <p className="text-[10px] text-text-muted">Reservations may only be booked on the hour or half-hour between 13:00 and 23:30.</p>
            </label>
          </div>

          <button
            type="button"
            onClick={() => void submitReservation()}
            className="mt-5 inline-flex items-center justify-center rounded-lg bg-brand-gold px-5 py-3 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#b08e4f] disabled:opacity-50"
          >
            Submit Reservation
          </button>
        </div>
      )}

      {!isCustomer && (
      <div className="grid gap-4">
        {reservations.length === 0 ? (
          <div className="rounded-3xl border border-brand-warm/40 bg-white p-6 text-center text-text-muted">No reservations returned.</div>
        ) : (
          reservations.map((reservation) => (
            <div key={reservation.id} className="rounded-3xl border border-brand-warm/40 bg-white p-5 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.28em] text-text-muted font-bold">Reservation #{reservation.id.slice(0, 8)}</p>
                  <h3 className="mt-1 text-lg font-serif font-semibold text-text-main">{reservation.guestName}</h3>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider ${
                    reservation.status === 'CONFIRMED' ? 'bg-green-100 text-green-700' :
                    reservation.status === 'PENDING' ? 'bg-amber-100 text-amber-700' :
                    reservation.status === 'CANCELLED' ? 'bg-red-100 text-red-700' :
                    'bg-brand-warm text-brand-gold'
                  }`}>
                    {reservation.status}
                  </span>
                </div>
              </div>
              
              <div className="mt-4 grid gap-4 sm:grid-cols-3 text-sm border-t border-brand-warm/30 pt-4">
                <div>
                  <p className="text-text-muted text-[10px] uppercase tracking-[0.28em] font-bold mb-1">Table</p>
                  <p className="font-medium">{reservation.tableNumber || 'Unassigned'}</p>
                </div>
                <div>
                  <p className="text-text-muted text-[10px] uppercase tracking-[0.28em] font-bold mb-1">Reservation Time</p>
                  <p className="font-medium">{new Date(reservation.reservationTime).toLocaleString()}</p>
                </div>
                <div className="sm:text-right">
                  <p className="text-text-muted text-[10px] uppercase tracking-[0.28em] font-bold mb-1">Lifecycle</p>
                  <p className="text-xs font-mono text-brand-gold">{reservation.status}</p>
                </div>
              </div>

              {isManager && (
                <div className="mt-6 flex flex-wrap gap-2 pt-4 border-t border-brand-warm/20">
                  <button
                    onClick={() => void updateStatus(reservation.id, 'CONFIRMED')}
                    disabled={reservation.status === 'CONFIRMED'}
                    className="px-3 py-1.5 rounded-lg bg-green-600 text-white text-[10px] font-bold uppercase tracking-wider hover:bg-green-700 disabled:opacity-50"
                  >
                    Confirm
                  </button>
                  <button
                    onClick={() => void updateStatus(reservation.id, 'PREPARING')}
                    disabled={reservation.status === 'PREPARING'}
                    className="px-3 py-1.5 rounded-lg bg-brand-gold text-white text-[10px] font-bold uppercase tracking-wider hover:bg-[#b08e4f] disabled:opacity-50"
                  >
                    Set Preparing
                  </button>
                  <button
                    onClick={() => void updateStatus(reservation.id, 'ARRIVED')}
                    disabled={reservation.status === 'ARRIVED'}
                    className="px-3 py-1.5 rounded-lg bg-text-main text-white text-[10px] font-bold uppercase tracking-wider hover:bg-black disabled:opacity-50"
                  >
                    Mark Arrived
                  </button>
                  <button
                    onClick={() => void updateStatus(reservation.id, 'CANCELLED')}
                    disabled={reservation.status === 'CANCELLED'}
                    className="px-3 py-1.5 rounded-lg border border-brand-red text-brand-red text-[10px] font-bold uppercase tracking-wider hover:bg-red-50 disabled:opacity-50"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
      )}
    </div>
  );
}
