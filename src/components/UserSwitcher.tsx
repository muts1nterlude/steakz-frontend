import { useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import type { AuthUser } from '../types';

interface UserEntry extends AuthUser {
  branchId: string | null;
}

const ROLE_ORDER = [
  'ADMIN', 'HQ_MANAGER', 'BRANCH_MANAGER',
  'CHEF', 'CHIEF', 'WAITER', 'CASHIER', 'HOST', 'DELIVERY_GUY', 'CUSTOMER',
];

const ROLE_COLORS: Record<string, string> = {
  ADMIN: 'bg-red-100 text-red-700',
  HQ_MANAGER: 'bg-purple-100 text-purple-700',
  BRANCH_MANAGER: 'bg-blue-100 text-blue-700',
  CHEF: 'bg-orange-100 text-orange-700',
  CHIEF: 'bg-red-100 text-red-700',
  WAITER: 'bg-green-100 text-green-700',
  CASHIER: 'bg-teal-100 text-teal-700',
  HOST: 'bg-pink-100 text-pink-700',
  DELIVERY_GUY: 'bg-yellow-100 text-yellow-700',
  CUSTOMER: 'bg-gray-100 text-gray-700',
};

export default function UserSwitcher() {
  const { login, user: currentUser } = useAuth();
  const [users, setUsers] = useState<UserEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [switching, setSwitching] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [fastEmail, setFastEmail] = useState('');

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get<UserEntry[]>('/api/admin/users');
      setUsers(response.data);
    } catch {
      setError('Must be logged in as ADMIN to load user list.');
    } finally {
      setLoading(false);
    }
  }, []);

  const handleToggle = () => {
    const next = !isOpen;
    setIsOpen(next);
    if (next && users.length === 0) {
      void fetchUsers();
    }
  };

  const loginAs = async (email: string) => {
    setSwitching(email);
    setError('');
    try {
      const res = await api.post<{ user?: AuthUser } | AuthUser>('/api/auth/login', {
        email,
        password: 'password123',
      });
      const userData = 'user' in res.data && res.data.user ? res.data.user : res.data as AuthUser;
      login(userData);
      if (users.length === 0) void fetchUsers();
    } catch {
      setError(`Login failed for ${email}. Check the password is 'password123'.`);
    } finally {
      setSwitching(null);
    }
  };

  const handleUserCard = (user: UserEntry) => {
    void loginAs(user.email);
  };

  const handleFastLogin = () => {
    if (fastEmail) void loginAs(fastEmail);
  };

  const grouped = ROLE_ORDER.reduce<Record<string, UserEntry[]>>((acc, role) => {
    const group = users.filter((u) => u.role === role);
    if (group.length > 0) acc[role] = group;
    return acc;
  }, {});

  return (
    <div className="border-t border-brand-warm/40 pt-3">
      <button
        onClick={handleToggle}
        className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-bold uppercase tracking-widest text-text-muted hover:bg-brand-warm/40 transition"
      >
        <span className="flex items-center gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          Dev: Users
        </span>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className={`h-3.5 w-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          fill="none" viewBox="0 0 24 24" stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <div className="mt-2 space-y-3">
          {error && (
            <p className="text-[10px] text-red-600 bg-red-50 border border-red-200 rounded-lg px-2 py-1.5 leading-tight">
              {error}
            </p>
          )}

          {loading ? (
            <p className="text-[10px] text-text-muted text-center py-2">Loading users...</p>
          ) : users.length > 0 ? (
            <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
              {Object.entries(grouped).map(([role, group]) => (
                <div key={role}>
                  <p className="text-[9px] uppercase tracking-widest text-text-muted font-bold px-1 mb-1">{role.replace(/_/g, ' ')}</p>
                  <div className="space-y-1">
                    {group.map((u) => (
                      <button
                        key={u.id}
                        onClick={() => handleUserCard(u)}
                        disabled={switching === u.email}
                        className={`w-full text-left px-2.5 py-2 rounded-xl border text-xs transition-all flex items-center gap-2 ${
                          currentUser?.id === u.id
                            ? 'border-brand-gold bg-brand-gold/8 ring-1 ring-brand-gold'
                            : 'border-brand-warm/30 hover:border-brand-gold hover:bg-bg-nude-canvas'
                        } disabled:opacity-50`}
                      >
                        <div className="h-6 w-6 rounded-full bg-brand-gold/10 flex items-center justify-center text-brand-gold text-[10px] font-bold shrink-0">
                          {u.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-text-main truncate leading-tight">{u.name}</p>
                          <p className="text-text-muted truncate text-[9px] leading-tight">{u.email}</p>
                        </div>
                        {switching === u.email && (
                          <span className="text-[9px] text-brand-gold animate-pulse">...</span>
                        )}
                        {currentUser?.id === u.id && (
                          <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded shrink-0 ${ROLE_COLORS[u.role] ?? 'bg-gray-100 text-gray-600'}`}>
                            YOU
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          <form onSubmit={(e) => { e.preventDefault(); handleFastLogin(); }} className="space-y-1.5 pt-1 border-t border-brand-warm/30">
            <p className="text-[9px] uppercase tracking-widest text-text-muted font-bold">Quick Login</p>
            <input
              type="email"
              value={fastEmail}
              onChange={(e) => setFastEmail(e.target.value)}
              placeholder="user@email.com"
              className="w-full px-2.5 py-1.5 text-xs border border-brand-warm rounded-lg bg-white"
              required
            />
            <button
              type="submit"
              disabled={!!switching}
              className="w-full py-1.5 bg-text-main text-white text-[9px] font-bold uppercase tracking-wider rounded-lg hover:bg-black transition disabled:opacity-50"
            >
              {switching ? 'Signing In...' : 'Login (pw: password123)'}
            </button>
          </form>

          {users.length > 0 && (
            <button
              onClick={() => void fetchUsers()}
              className="w-full text-[9px] text-text-muted hover:text-brand-gold text-center py-1"
            >
              Refresh user list
            </button>
          )}
        </div>
      )}
    </div>
  );
}

