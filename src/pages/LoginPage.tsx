import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api, { getAxiosErrorMessage } from '../api/axios';
import type { AuthUser } from '../types';

interface AuthResponse {
  success: boolean;
  token?: string;
  user: AuthUser;
}

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await api.post<AuthResponse | AuthUser>('/api/auth/login', { email, password });
      const user = 'user' in response.data ? response.data.user : response.data;
      login(user);
      const destinations: Record<string, string> = {
        CUSTOMER:       '/',
        ADMIN:          '/admin',
        HQ_MANAGER:     '/hq-manager',
        BRANCH_MANAGER: '/branch-manager',
        CHEF:           '/chef',
        WAITER:         '/waiter',
        CASHIER:        '/cashier',
        HOST:           '/host',
        DELIVERY_GUY:   '/delivery',
      };
      navigate(destinations[user.role] ?? '/dashboard');
    } catch (err: unknown) {
      setError(getAxiosErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md w-full mx-auto my-12 bg-white rounded-lg border border-brand-warm/60 p-8 shadow-xs space-y-6">
      <div className="text-center space-y-1">
        <span className="text-[10px] uppercase tracking-widest text-brand-gold font-bold">Secure Access Gateway</span>
        <h2 className="text-2xl text-text-main font-serif font-semibold">Welcome Back</h2>
        <p className="text-xs text-text-muted">Enter credentials to manage STEAKZ MIS.</p>
      </div>

      {error && (
        <div className="p-3 bg-red-50 text-brand-red text-xs font-medium rounded-lg border border-red-200/50">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="email" className="text-xs font-semibold text-text-muted block">Corporate Email Address</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            autoComplete="email"
            placeholder="name@steakz.com"
            className="w-full px-4 py-2.5 rounded-lg border border-brand-warm bg-bg-nude-canvas/40 text-sm focus:bg-white transition"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="password" className="text-xs font-semibold text-text-muted block">Account Password</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            autoComplete="current-password"
            placeholder="Password"
            className="w-full px-4 py-2.5 rounded-lg border border-brand-warm bg-bg-nude-canvas/40 text-sm focus:bg-white transition"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 bg-brand-gold hover:bg-[#b08e4f] disabled:bg-brand-gold/50 text-white text-xs font-semibold tracking-wider uppercase rounded-lg shadow-sm transition duration-200 mt-2 cursor-pointer"
        >
          {loading ? 'Authenticating Session...' : 'Sign In To Portal'}
        </button>
      </form>

      <div className="text-center pt-2">
        <p className="text-xs text-text-muted">
          Need an account?{' '}
          <Link to="/register" className="text-brand-gold font-semibold hover:underline">
            Register
          </Link>
        </p>
      </div>
    </div>
  );
}
