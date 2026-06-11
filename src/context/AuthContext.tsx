import { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import api, { setApiActiveBranchId } from '../api/axios';
import type { AuthUser, RestaurantBranch } from '../types';

interface AuthEnvelope {
  user?: unknown;
}

interface AuthContextType {
  user: AuthUser | null;
  branches: RestaurantBranch[];
  activeBranchId: string | null;
  authLoading: boolean;
  login: (userData: AuthUser) => void;
  logout: () => Promise<void>;
  setActiveBranchId: (branchId: string | null) => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

function isAuthUser(value: unknown): value is AuthUser {
  if (!value || typeof value !== 'object') return false;

  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate['id'] === 'string' &&
    typeof candidate['name'] === 'string' &&
    typeof candidate['email'] === 'string' &&
    typeof candidate['role'] === 'string' &&
    (typeof candidate['branchId'] === 'string' || candidate['branchId'] === null) &&
    typeof candidate['is_active'] === 'boolean'
  );
}

function extractAuthUser(value: unknown): AuthUser | null {
  if (isAuthUser(value)) return value;

  const envelope = value as AuthEnvelope;
  if (isAuthUser(envelope?.user)) return envelope.user;

  return null;
}

const ACTIVE_BRANCH_KEY = 'STEAKZ_ACTIVE_BRANCH_ID';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [branches, setBranches] = useState<RestaurantBranch[]>([]);
  const [activeBranchId, setActiveBranchIdState] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const saved = window.localStorage.getItem(ACTIVE_BRANCH_KEY);
    return saved && saved !== 'global' ? saved : null;
  });
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function loadCurrentUser() {
      try {
        const res = await api.get<unknown>('/api/auth/me');
        if (mounted) setUser(extractAuthUser(res.data));
      } catch {
        if (mounted) setUser(null);
      } finally {
        if (mounted) setAuthLoading(false);
      }
    }

    void loadCurrentUser();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      setApiActiveBranchId(null);
      setActiveBranchIdState(null);
      window.localStorage.removeItem(ACTIVE_BRANCH_KEY);
      return;
    }

    if (user.role === 'ADMIN' || user.role === 'HQ_MANAGER') {
      setApiActiveBranchId(activeBranchId);
      return;
    }

    setApiActiveBranchId(null);
    if (activeBranchId !== null) {
      setActiveBranchIdState(null);
      window.localStorage.removeItem(ACTIVE_BRANCH_KEY);
    }
  }, [activeBranchId, user, authLoading]);

  useEffect(() => {
    let mounted = true;

    async function loadBranches() {
      try {
        const response = await api.get<RestaurantBranch[]>('/api/branches');
        if (mounted) setBranches(Array.isArray(response.data) ? response.data : []);
      } catch {
        if (mounted) setBranches([]);
      }
    }

    if (user) {
      void loadBranches();
    }

    return () => {
      mounted = false;
    };
  }, [user]);

  function login(userData: AuthUser) {
    setUser(extractAuthUser(userData));
  }

  async function logout() {
    try {
      await api.post('/api/auth/logout');
    } catch {
      // intentionally ignore
    }
    setUser(null);
    setBranches([]);
    setActiveBranchIdState(null);
    window.localStorage.removeItem(ACTIVE_BRANCH_KEY);
    setApiActiveBranchId(null);
  }

  function setActiveBranchId(branchId: string | null) {
    // Apply to the API client immediately so refetches triggered by this
    // change use the new branch (the sync effect runs too late for that).
    if (user?.role === 'ADMIN' || user?.role === 'HQ_MANAGER') {
      setApiActiveBranchId(branchId);
    }

    if (branchId === null) {
      window.localStorage.removeItem(ACTIVE_BRANCH_KEY);
      setActiveBranchIdState(null);
      return;
    }

    window.localStorage.setItem(ACTIVE_BRANCH_KEY, branchId);
    setActiveBranchIdState(branchId);
  }

  return (
    <AuthContext.Provider value={{ user, branches, activeBranchId, authLoading, login, logout, setActiveBranchId }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
