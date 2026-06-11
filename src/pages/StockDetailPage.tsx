import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import api, { getAxiosErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import Alert from '../components/Alert';
import LoadingSpinner from '../components/LoadingSpinner';
import type { InventoryAsset } from '../types';

function canCreateProcurementOrder(role: string) {
  return role === 'ADMIN' || role === 'HQ_MANAGER' || role === 'BRANCH_MANAGER';
}

export default function StockDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [item, setItem] = useState<InventoryAsset | null>(null);
  const [quantityRequested, setQuantityRequested] = useState(1);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!id) return;

    let mounted = true;

    async function fetchAsset() {
      try {
        setLoading(true);
        setError('');
        const response = await api.get<InventoryAsset>(`/api/inventory/${id}`);
        if (!mounted) return;
        setItem(response.data);
        setQuantityRequested(Math.max(1, response.data.lowStockAlertAt - response.data.quantity + 1));
      } catch (err: unknown) {
        if (mounted) {
          if (axios.isAxiosError(err) && (err.response?.status === 403 || err.response?.status === 404)) {
            navigate('/404', { replace: true });
            return;
          }
          setError(getAxiosErrorMessage(err, 'Unable to load this ingredient profile.'));
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    void fetchAsset();

    return () => {
      mounted = false;
    };
  }, [id, navigate]);

  async function handleRequisition() {
    if (!item) return;

    setSubmitting(true);
    setMessage('');
    setError('');

    try {
      await api.post('/api/procurement', {
        inventoryItemId: item.id,
        quantityRequested,
      });
      setMessage('Supply requisition sent to Corporate HQ.');
    } catch (err: unknown) {
      setError(getAxiosErrorMessage(err, 'A pending procurement order may already be in transit for this ingredient.'));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <LoadingSpinner label="Loading ingredient profile..." />;
  if (error && !item) return <Alert type="error">{error}</Alert>;
  if (!item) return <div className="empty-state">Inventory profile could not be located.</div>;

  const isLowStock = item.quantity <= item.lowStockAlertAt;
  const authorizedForProcurement = user ? canCreateProcurementOrder(user.role) : false;

  return (
    <div className="stack">
      <div className="page-header flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-serif">{item.itemName}</h1>
          <p className="text-xs text-text-muted mt-1">Ingredient asset profile #{item.id}</p>
        </div>
        <button
          onClick={() => navigate('/inventory')}
          className="px-4 py-2 border border-brand-warm text-brand-accent hover:bg-bg-nude-canvas text-[11px] font-bold uppercase tracking-wider rounded transition-all cursor-pointer"
        >
          Back to Ledger
        </button>
      </div>

      {isLowStock && (
        <section className="card border-brand-red/30 bg-red-50/50">
          <div className="space-y-1">
            <h2 className="text-base font-serif font-semibold text-brand-red">Low Stock Warning</h2>
            <p className="text-xs text-brand-red">
              Current quantity is at or below the reorder level. Authorized users can trigger an HQ supply requisition.
            </p>
          </div>
        </section>
      )}

      {message && <Alert type="success">{message}</Alert>}
      {error && <Alert type="error">{error}</Alert>}

      <section className="card stack">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <p><strong className="text-text-muted font-bold uppercase tracking-wider text-[10px]">Unit:</strong> {item.unit}</p>
          <p><strong className="text-text-muted font-bold uppercase tracking-wider text-[10px]">Branch:</strong> {item.branch.name} ({item.branch.location})</p>
          <p>
            <strong className="text-text-muted font-bold uppercase tracking-wider text-[10px]">Quantity:</strong>{' '}
            <span className={`px-2 py-0.5 rounded-md font-bold ${isLowStock ? 'bg-red-50 text-brand-red border border-red-100' : 'bg-emerald-50 text-emerald-700 border border-emerald-100'}`}>
              {item.quantity} {item.unit}
            </span>
          </p>
          <p><strong className="text-text-muted font-bold uppercase tracking-wider text-[10px]">Alert Level:</strong> {item.lowStockAlertAt} {item.unit}</p>
          <p><strong className="text-text-muted font-bold uppercase tracking-wider text-[10px]">Active Orders:</strong> {item._count.orders}</p>
        </div>
      </section>

      {isLowStock && authorizedForProcurement && (
        <section className="card stack max-w-lg">
          <div>
            <h2 className="text-base font-serif font-semibold">HQ Supply Requisition</h2>
            <p className="text-xs text-text-muted mt-1">
              Submit a procurement request for this ingredient profile.
            </p>
          </div>

          <label htmlFor="quantityRequested" className="text-xs font-bold uppercase tracking-wider text-text-muted">
            Quantity Requested
          </label>
          <input
            id="quantityRequested"
            type="number"
            min="1"
            value={quantityRequested}
            onChange={(event) => setQuantityRequested(Math.max(1, Number(event.target.value)))}
            className="w-full px-4 py-2.5 rounded-lg border border-brand-warm bg-bg-nude-canvas/40 text-sm focus:bg-white transition"
          />

          <button
            className="px-6 py-3 bg-brand-gold hover:bg-[#b08e4f] text-white text-xs font-bold uppercase tracking-wider rounded transition-all cursor-pointer shadow-sm"
            onClick={() => void handleRequisition()}
            disabled={submitting}
          >
            {submitting ? 'Dispatching...' : 'Trigger HQ Supply Requisition'}
          </button>
        </section>
      )}

      {isLowStock && !authorizedForProcurement && (
        <Alert type="info">Your role has read-only clearance for procurement controls.</Alert>
      )}
    </div>
  );
}
