import { useMemo } from 'react';
import { useAuth } from '../context/AuthContext';

export default function BranchSelector() {
  const { user, branches, activeBranchId, setActiveBranchId } = useAuth();

  const isGlobalUser = useMemo(
    () => user?.role === 'ADMIN' || user?.role === 'HQ_MANAGER',
    [user]
  );

  if (!user || !isGlobalUser) {
    return null;
  }

  return (
    <div className="bg-white border border-brand-warm px-4 py-3 rounded-lg shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div>
        <p className="text-[10px] uppercase tracking-[0.32em] text-text-muted font-semibold">Branch Context</p>
        <p className="text-xs text-text-main mt-1">Select a branch for scoped inventory, orders, and analytics.</p>
      </div>

      <label className="flex items-center gap-3 text-sm text-text-main">
        <span className="font-semibold">Active Branch</span>
        <select
          value={activeBranchId ?? 'global'}
          onChange={(event) => {
            const value = event.target.value;
            setActiveBranchId(value === 'global' ? null : value);
          }}
          className="px-3 py-2 rounded-lg border border-brand-warm bg-bg-nude-canvas text-sm text-text-main"
        >
          <option value="global">Global HQ</option>
          {branches.map((branch) => (
            <option key={branch.id} value={branch.id}>
              {branch.city && branch.city !== branch.name ? `${branch.name} — ${branch.city}` : branch.name}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
