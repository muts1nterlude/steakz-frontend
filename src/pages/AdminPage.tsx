import { useEffect, useState } from 'react';
import useApi from '../hooks/useApi';
import Alert from '../components/Alert';
import LoadingSpinner from '../components/LoadingSpinner';

interface UserRecord {
  id: string;
  name: string;
  email: string;
  role: string;
  is_active: boolean;
}

interface BranchRecord {
  id: string;
  name: string;
  city: string;
  address: string;
}

export default function AdminPage() {
  const api = useApi();
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [branchName, setBranchName] = useState('');
  const [branchCity, setBranchCity] = useState('');
  const [branchAddress, setBranchAddress] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    let mounted = true;

    async function loadAdminData() {
      try {
        setLoading(true);
        setError('');
        const [usersRes, branchesRes] = await Promise.all([
          api.get<UserRecord[]>('/api/admin/users'),
          api.get<BranchRecord[]>('/api/branches'),
        ]);

        if (!mounted) return;
        setUsers(usersRes.data);
        setBranches(branchesRes.data);
      } catch {
        if (mounted) setError('Unable to load user and branch administration data.');
      } finally {
        if (mounted) setLoading(false);
      }
    }

    void loadAdminData();
    return () => {
      mounted = false;
    };
  }, []); // api is stable (memoized in useApi)

  async function createBranch() {
    setError('');
    setStatusMessage('');
    try {
      const response = await api.post<BranchRecord>('/api/branches', {
        name: branchName,
        location: branchAddress || branchCity,
        city: branchCity,
        address: branchAddress,
      });
      setBranches((prev) => [...prev, response.data]);
      setBranchName('');
      setBranchCity('');
      setBranchAddress('');
      setStatusMessage('Branch created successfully.');
    } catch {
      setError('Unable to create branch.');
    }
  }

  async function changeUserRole(userId: string, role: string) {
    setError('');
    setStatusMessage('');
    try {
      await api.put(`/api/admin/users/${userId}/role`, { role });
      setUsers((prev) => prev.map((user) => (user.id === userId ? { ...user, role } : user)));
      setStatusMessage('User role updated successfully.');
    } catch {
      setError('Unable to update user role.');
    }
  }

  async function toggleUserStatus(userId: string, currentStatus: boolean) {
    setError('');
    setStatusMessage('');
    try {
      const newStatus = !currentStatus;
      await api.put(`/api/admin/users/${userId}/status`, { is_active: newStatus });
      setUsers((prev) => prev.map((user) => (user.id === userId ? { ...user, is_active: newStatus } : user)));
      setStatusMessage('User status updated successfully.');
    } catch {
      setError('Unable to update user status.');
    }
  }

  async function deleteUser(userId: string) {
    setError('');
    setStatusMessage('');
    try {
      await api.delete(`/api/admin/users/${userId}`);
      setUsers((prev) => prev.filter((user) => user.id !== userId));
      setStatusMessage('User deleted successfully.');
    } catch {
      setError('Unable to delete user.');
    }
  }

  if (loading) return <LoadingSpinner label="Loading admin controls..." />;

  return (
    <div className="space-y-6">
      <div className="border-b border-brand-warm/40 pb-5">
        <h2 className="text-3xl text-text-main font-serif font-semibold tracking-tight">System Governance</h2>
        <p className="text-xs text-text-muted mt-1">Manage branches, users, and role assignments.</p>
      </div>

      {error && <Alert type="error">{error}</Alert>}
      {statusMessage && <Alert type="success">{statusMessage}</Alert>}

      <section className="rounded-3xl border border-brand-warm/40 bg-white p-5 shadow-sm">
        <h3 className="text-base font-semibold text-text-main">Create Branch</h3>
        <div className="grid gap-3 md:grid-cols-3 mt-4">
          <input
            value={branchName}
            onChange={(event) => setBranchName(event.target.value)}
            placeholder="Branch name"
            className="w-full rounded-lg border border-brand-warm bg-bg-nude-canvas px-4 py-2 text-sm"
          />
          <input
            value={branchCity}
            onChange={(event) => setBranchCity(event.target.value)}
            placeholder="City"
            className="w-full rounded-lg border border-brand-warm bg-bg-nude-canvas px-4 py-2 text-sm"
          />
          <input
            value={branchAddress}
            onChange={(event) => setBranchAddress(event.target.value)}
            placeholder="Address"
            className="w-full rounded-lg border border-brand-warm bg-bg-nude-canvas px-4 py-2 text-sm"
          />
        </div>
        <button
          type="button"
          onClick={() => void createBranch()}
          className="mt-4 rounded-lg bg-brand-gold px-5 py-2 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#b08e4f]"
        >
          Create Branch
        </button>
      </section>

      <section className="rounded-3xl border border-brand-warm/40 bg-white p-5 shadow-sm">
        <h3 className="text-base font-semibold text-text-main">Branch Directory</h3>
        <div className="mt-4 grid gap-4">
          {branches.map((branch) => (
            <div key={branch.id} className="rounded-2xl border border-brand-warm/30 p-4 bg-bg-nude-sidebar/70">
              <p className="font-semibold text-text-main">{branch.name}</p>
              <p className="text-xs text-text-muted">{branch.city} — {branch.address}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-3xl border border-brand-warm/40 bg-white p-5 shadow-sm">
        <h3 className="text-base font-semibold text-text-main">User Management</h3>
        <div className="mt-4 space-y-4">
          {users.map((user) => (
            <div key={user.id} className="rounded-2xl border border-brand-warm/30 p-4 bg-bg-nude-sidebar/70">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <p className="font-semibold text-text-main">{user.name}</p>
                  <p className="text-xs text-text-muted">{user.email}</p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <select
                    value={user.role}
                    onChange={(event) => void changeUserRole(user.id, event.target.value)}
                    className="rounded-lg border border-brand-warm bg-white px-3 py-2 text-xs"
                  >
                    <option value="ADMIN">ADMIN</option>
                    <option value="HQ_MANAGER">HQ_MANAGER</option>
                    <option value="BRANCH_MANAGER">BRANCH_MANAGER</option>
                    <option value="CHEF">CHEF</option>
                    <option value="WAITER">WAITER</option>
                    <option value="CASHIER">CASHIER</option>
                    <option value="HOST">HOST</option>
                    <option value="DELIVERY_GUY">DELIVERY_GUY</option>
                    <option value="CUSTOMER">CUSTOMER</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => void toggleUserStatus(user.id, user.is_active)}
                    className="rounded-lg border border-brand-warm px-3 py-2 text-xs uppercase tracking-wider"
                  >
                    {user.is_active ? 'Deactivate' : 'Activate'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteUser(user.id)}
                    className="rounded-lg border border-brand-red text-brand-red px-3 py-2 text-xs uppercase tracking-wider hover:bg-red-50"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
