import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api, { getAxiosErrorMessage } from '../api/axios';
import type { AuthUser } from '../types';

interface AuthResponse {
  success: boolean;
  token?: string;
  user?: AuthUser;
}

export default function RegisterPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [branchId, setBranchId] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setSuccess(false);
    setLoading(true);

    try {
      const response = await api.post<AuthResponse>('/api/auth/register', {
        name,
        email,
        password,
        branchId: branchId.trim() === '' ? null : branchId,
      });

      setSuccess(true);
      if (response.data.user) {
        login(response.data.user);
        navigate('/dashboard');
        return;
      }

      window.setTimeout(() => navigate('/login'), 1200);
    } catch (err: unknown) {
      setError(getAxiosErrorMessage(err, 'Registration failed. Please check the submitted details.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md w-full mx-auto my-8 bg-white rounded-lg border border-brand-warm/60 p-8 shadow-xs space-y-6">
      <div className="text-center space-y-1">
        <span className="text-[10px] uppercase tracking-widest text-brand-gold font-bold">Identity Management</span>
        <h2 className="text-2xl text-text-main font-serif font-semibold">Create Account</h2>
        <p className="text-xs text-text-muted">Leave Branch ID blank to default to Global HQ.</p>
      </div>

      {error && (
        <div className="p-3 bg-red-50 text-brand-red text-xs font-medium rounded-lg border border-red-200/50">
          {error}
        </div>
      )}

      {success && (
        <div className="p-3 bg-emerald-50 text-emerald-700 text-xs font-medium rounded-lg border border-emerald-200/50">
          Profile created. Redirecting to sign in...
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="name" className="text-xs font-semibold text-text-muted block">Full Name</label>
          <input
            id="name"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
            autoComplete="name"
            placeholder="John Doe"
            className="w-full px-4 py-2.5 rounded-lg border border-brand-warm bg-bg-nude-canvas/40 text-sm focus:bg-white transition"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="register-email" className="text-xs font-semibold text-text-muted block">Corporate Email Address</label>
          <input
            id="register-email"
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
          <label htmlFor="register-password" className="text-xs font-semibold text-text-muted block">Account Password</label>
          <input
            id="register-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            autoComplete="new-password"
            placeholder="Minimum 8 characters"
            className="w-full px-4 py-2.5 rounded-lg border border-brand-warm bg-bg-nude-canvas/40 text-sm focus:bg-white transition"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="branch-id" className="text-xs font-semibold text-text-muted block">Assigned Branch UUID</label>
          <input
            id="branch-id"
            type="text"
            value={branchId}
            onChange={(event) => setBranchId(event.target.value)}
            placeholder="Optional UUID"
            className="w-full px-4 py-2.5 rounded-lg border border-brand-warm bg-bg-nude-canvas/40 text-sm focus:bg-white transition"
          />
        </div>

        <button
          type="submit"
          disabled={loading || success}
          className="w-full py-3 bg-brand-gold hover:bg-[#b08e4f] disabled:bg-brand-gold/50 text-white text-xs font-semibold tracking-wider uppercase rounded-lg shadow-sm transition duration-200 mt-2 cursor-pointer"
        >
          {loading ? 'Creating Account...' : 'Create Account'}
        </button>
      </form>

      <div className="text-center pt-2">
        <p className="text-xs text-text-muted">
          Already have an account?{' '}
          <Link to="/login" className="text-brand-gold font-semibold hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
