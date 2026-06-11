import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { getAxiosErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import Alert from '../components/Alert';
import LoadingSpinner from '../components/LoadingSpinner';
import type { InventoryAsset } from '../types';

interface InventoryResponse {
  success: boolean;
  data: InventoryAsset[];
  pagination: {
    totalItems: number;
    totalPages: number;
    currentPage: number;
    limit: number;
  };
}

function stockBadge(item: InventoryAsset) {
  const lowStock = item.quantity <= item.lowStockAlertAt;
  return lowStock ? (
    <span className="px-2.5 py-1 text-[10px] font-bold rounded-lg bg-red-50 text-brand-red border border-red-100">
      LOW STOCK
    </span>
  ) : (
    <span className="px-2.5 py-1 text-[10px] font-bold rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-100">
      HEALTHY
    </span>
  );
}

export default function InventoryPage() {
  const navigate = useNavigate();
  const { user, activeBranchId } = useAuth();
  const [items, setItems] = useState<InventoryAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;

    async function fetchInventory() {
      try {
        setLoading(true);
        setError('');
        const response = await api.get<InventoryResponse>('/api/inventory');
        if (mounted) {
          const data = response.data?.data;
          setItems(Array.isArray(data) ? data : []);
        }
      } catch (err: unknown) {
        if (mounted) {
          setError(getAxiosErrorMessage(err, 'Unable to load inventory ledger.'));
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    void fetchInventory();

    return () => {
      mounted = false;
    };
  }, []);

  if (loading) return <LoadingSpinner label="Loading inventory ledger..." />;
  if (error) return <Alert type="error">{error}</Alert>;

  const lowStockCount = items.filter((item) => item.quantity <= item.lowStockAlertAt).length;
  const scopeLabel =
    user?.role === 'HQ_MANAGER' || user?.role === 'ADMIN'
      ? activeBranchId === null
        ? 'Global HQ scope'
        : `Active branch ${activeBranchId} scope`
      : `Branch ${user?.branchId ?? 'local'} scope`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-brand-warm/40 pb-5">
        <div>
          <h2 className="text-3xl text-text-main font-serif font-semibold tracking-tight">Inventory Ledger</h2>
          <p className="text-xs text-text-muted mt-1">
            Tenant-isolated ingredient assets from the STEAKZ MIS backend. {scopeLabel}.
          </p>
        </div>
      </div>

      {lowStockCount > 0 && (
        <Alert type="error">
          {lowStockCount} ingredient profile{lowStockCount === 1 ? '' : 's'} require procurement review.
        </Alert>
      )}

      <div className="bg-white rounded-lg border border-brand-warm/50 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-bg-nude-sidebar/80 text-text-muted text-[11px] font-bold uppercase tracking-wider border-b border-brand-warm/30">
                <th className="px-6 py-4">Ingredient</th>
                <th className="px-6 py-4">Unit</th>
                <th className="px-6 py-4">Quantity</th>
                <th className="px-6 py-4">Alert Level</th>
                <th className="px-6 py-4">Branch</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-warm/20 text-xs text-text-main">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-text-muted">
                    No inventory records returned for this session.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id} className="hover:bg-bg-nude-canvas/20 transition-colors">
                    <td className="px-6 py-4 font-medium text-sm text-text-main">{item.itemName}</td>
                    <td className="px-6 py-4">{item.unit}</td>
                    <td className="px-6 py-4 font-semibold">{item.quantity}</td>
                    <td className="px-6 py-4">{item.lowStockAlertAt}</td>
                    <td className="px-6 py-4">
                      <span className="text-xs bg-neutral-50 px-2 py-0.5 rounded border border-brand-warm/40 text-text-muted">
                        {item.branch.name}
                      </span>
                    </td>
                    <td className="px-6 py-4">{stockBadge(item)}</td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => navigate(`/inventory/${item.id}`)}
                        className="px-3 py-1.5 border border-brand-gold text-brand-gold font-semibold rounded-lg hover:bg-bg-nude-canvas transition duration-150 cursor-pointer text-[11px] uppercase tracking-wider"
                      >
                        Inspect
                      </button>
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
