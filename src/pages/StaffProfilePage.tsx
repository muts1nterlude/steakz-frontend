import React from 'react';
import { useAuth } from '../context/AuthContext';

export function StaffProfilePage() {
  const { user } = useAuth();

  if (!user) {
    return (
      <div className="p-8 text-center text-[#756d64]">
        No active authenticated staff node detected. Please sign in.
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg-nude-canvas p-8 text-brand-accent flex justify-center items-center">
      <div className="bg-white w-full max-w-2xl p-8 rounded-2xl border border-brand-warm/60 shadow-sm">
        <div className="flex justify-between items-center border-b border-brand-warm/30 pb-6 mb-6">
          <div>
            <h1 className="text-3xl font-serif font-bold text-text-main">{user.name}</h1>
            <p className="text-xs text-text-muted font-mono mt-1">{user.email}</p>
          </div>
          <span className="px-3 py-1 bg-bg-nude-sidebar text-brand-gold text-xs font-mono font-bold uppercase rounded border border-brand-warm/60 tracking-wider">
            {user.role}
          </span>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <div className="p-4 bg-bg-nude-sidebar/50 rounded-lg border border-brand-warm/40">
            <span className="text-[10px] uppercase font-bold tracking-wider text-text-muted block mb-1">
              Branch Tenant Isolation ID
            </span>
            <span className="text-sm font-semibold font-mono text-text-main">
              🏢 {user.branchId ?? 'GLOBAL HQ NODE'}
            </span>
          </div>
          <div className="p-4 bg-bg-nude-sidebar/50 rounded-lg border border-brand-warm/40">
            <span className="text-[10px] uppercase font-bold tracking-wider text-text-muted block mb-1">
              Operational Clearance Status
            </span>
            <span className="text-sm font-semibold text-emerald-600 flex items-center gap-1">
              🛡️ Active Session Verified
            </span>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-brand-warm/30 flex justify-end">
          <button 
            onClick={() => window.history.back()}
            className="px-6 py-2.5 bg-brand-gold hover:bg-[#b08e4f] text-white text-xs font-bold uppercase tracking-wider rounded transition-all cursor-pointer shadow-sm"
          >
            Return to Management Console
          </button>
        </div>
      </div>
    </div>
  );
}