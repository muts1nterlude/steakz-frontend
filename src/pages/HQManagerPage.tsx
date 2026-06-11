import { useEffect, useState } from 'react';
import useApi from '../hooks/useApi';
import Alert from '../components/Alert';
import LoadingSpinner from '../components/LoadingSpinner';

interface BranchPerformance {
  branchId: string;
  branchName: string;
  location: string;
  totalOrders: number;
  totalReservations: number;
  totalRevenue: number;
}

interface TopItem {
  itemId: string;
  name: string;
  category: string;
  price: number;
  totalUnitsSold: number;
}

interface InventoryAlert {
  itemId: string;
  itemName: string;
  currentStock: number;
  unit: string;
  threshold: number;
  branchName: string;
}

interface AnalyticsResponse {
  summary: {
    totalEnterpriseRevenue: number;
    totalEnterpriseOrders: number;
    activeAlertsCount: number;
  };
  branchPerformance: BranchPerformance[];
  topSellingItems: TopItem[];
  inventoryAlerts: InventoryAlert[];
}

interface ExpertRecord {
  id: string;
  name: string;
  role: string;
}

export default function HQManagerPage() {
  const api = useApi();
  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null);
  const [experts, setExperts] = useState<ExpertRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;

    async function loadHQData() {
      try {
        setLoading(true);
        setError('');
        const [analyticsRes, expertsRes] = await Promise.all([
          api.get<AnalyticsResponse>('/api/hq/analytics'),
          api.get<ExpertRecord[]>('/api/hq/experts'),
        ]);

        if (!mounted) return;
        setAnalytics(analyticsRes.data);
        setExperts(expertsRes.data);
      } catch {
        if (mounted) setError('Unable to load HQ analytics.');
      } finally {
        if (mounted) setLoading(false);
      }
    }

    void loadHQData();
    return () => {
      mounted = false;
    };
  }, [api]); // re-fetch when the active branch selection changes

  if (loading) return <LoadingSpinner label="Loading HQ analytics..." />;

  return (
    <div className="space-y-6">
      <div className="border-b border-brand-warm/40 pb-5">
        <h2 className="text-3xl text-text-main font-serif font-semibold tracking-tight">Enterprise Oversight</h2>
        <p className="text-xs text-text-muted mt-1">Revenue and analytics for the HQ leadership team.</p>
      </div>

      {error && <Alert type="error">{error}</Alert>}

      {analytics?.summary && (
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-3xl border border-brand-warm/40 bg-white p-5 shadow-sm">
            <p className="text-xs uppercase tracking-[0.28em] text-text-muted">Enterprise Revenue</p>
            <p className="mt-3 text-3xl font-serif text-text-main">£{analytics.summary.totalEnterpriseRevenue.toFixed(2)}</p>
          </div>
          <div className="rounded-3xl border border-brand-warm/40 bg-white p-5 shadow-sm">
            <p className="text-xs uppercase tracking-[0.28em] text-text-muted">Total Orders</p>
            <p className="mt-3 text-3xl font-serif text-text-main">{analytics.summary.totalEnterpriseOrders}</p>
          </div>
          <div className="rounded-3xl border border-brand-warm/40 bg-white p-5 shadow-sm">
            <p className="text-xs uppercase tracking-[0.28em] text-text-muted">Stock Alerts</p>
            <p className="mt-3 text-3xl font-serif text-brand-red">{analytics.summary.activeAlertsCount}</p>
          </div>
        </div>
      )}

      {analytics && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-3xl border border-brand-warm/40 bg-white p-5 shadow-sm">
            <h3 className="text-base font-semibold text-text-main">Branch Performance</h3>
            <div className="mt-4 space-y-3 text-sm">
              {analytics.branchPerformance.length ? (
                analytics.branchPerformance.map((branch) => (
                  <div key={branch.branchId} className="flex items-center justify-between rounded-2xl border border-brand-warm/20 p-3 bg-bg-nude-sidebar/40">
                    <div>
                      <p className="font-semibold text-text-main">{branch.branchName}</p>
                      <p className="text-xs text-text-muted">{branch.totalOrders} orders · {branch.totalReservations} reservations</p>
                    </div>
                    <span className="font-semibold text-brand-gold">£{branch.totalRevenue.toFixed(2)}</span>
                  </div>
                ))
              ) : (
                <p className="text-sm text-text-muted">No branch performance data.</p>
              )}
            </div>
          </div>

          <div className="rounded-3xl border border-brand-warm/40 bg-white p-5 shadow-sm">
            <h3 className="text-base font-semibold text-text-main">Top Selling Items</h3>
            <div className="mt-4 space-y-3 text-sm">
              {analytics.topSellingItems.length ? (
                analytics.topSellingItems.map((item) => (
                  <div key={item.itemId} className="flex items-center justify-between">
                    <div>
                      <span className="font-medium">{item.name}</span>
                      <span className="ml-2 text-xs text-text-muted">{item.category}</span>
                    </div>
                    <span className="font-semibold">{item.totalUnitsSold} sold</span>
                  </div>
                ))
              ) : (
                <p className="text-sm text-text-muted">No top selling items returned.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {analytics?.inventoryAlerts && analytics.inventoryAlerts.length > 0 && (
        <div className="rounded-3xl border border-brand-red/30 bg-red-50/40 p-5 shadow-sm">
          <h3 className="text-base font-semibold text-brand-red">Inventory Alerts</h3>
          <div className="mt-4 space-y-2 text-sm">
            {analytics.inventoryAlerts.map((alert) => (
              <div key={alert.itemId} className="flex items-center justify-between rounded-xl border border-red-100 bg-white p-3">
                <div>
                  <p className="font-semibold text-text-main">{alert.itemName}</p>
                  <p className="text-xs text-text-muted">{alert.branchName}</p>
                </div>
                <span className="text-xs text-brand-red font-bold">{alert.currentStock} / {alert.threshold} {alert.unit}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-3xl border border-brand-warm/40 bg-white p-5 shadow-sm">
        <h3 className="text-base font-semibold text-text-main">Expert Team</h3>
        <div className="mt-4 space-y-3 text-sm">
          {experts.length ? (
            experts.map((expert) => (
              <div key={expert.id} className="rounded-2xl border border-brand-warm/30 p-3 bg-bg-nude-sidebar/40">
                <p className="font-semibold text-text-main">{expert.name}</p>
                <p className="text-xs text-text-muted">{expert.role}</p>
              </div>
            ))
          ) : (
            <p className="text-sm text-text-muted">No expert records returned.</p>
          )}
        </div>
      </div>
    </div>
  );
}
