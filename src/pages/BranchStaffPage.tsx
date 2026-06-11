import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import api, { getAxiosErrorMessage } from '../api/axios';
import Alert from '../components/Alert';
import LoadingSpinner from '../components/LoadingSpinner';
import type { StaffMember } from '../types';

// Type definitions for our Corporate Culinary Experts
interface ExpertChef {
  id: string;
  name: string;
  role: string;
  branch?: { name: string };
}

function statusTone(status: StaffMember['status']) {
  if (status === 'ACTIVE') return 'bg-emerald-500';
  if (status === 'ON_LEAVE') return 'bg-amber-400';
  return 'bg-brand-red';
}

export default function BranchStaffPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, activeBranchId } = useAuth();

  // When a global user switches branch in the selector, follow it
  const isGlobalUser = user?.role === 'ADMIN' || user?.role === 'HQ_MANAGER';
  useEffect(() => {
    if (isGlobalUser && activeBranchId && id && activeBranchId !== id) {
      navigate(`/branch-staff/${activeBranchId}`, { replace: true });
    }
  }, [activeBranchId, id, isGlobalUser, navigate]);


  // Core Personnel States
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // 🎯 Expert Auditor Assignment States
  const [experts, setExperts] = useState<ExpertChef[]>([]);
  const [selectedStaffId, setSelectedStaffId] = useState<string>('');
  const [selectedExpertId, setSelectedExpertId] = useState<string>('');
  const [assignmentStatus, setAssignmentStatus] = useState<string>('');
  const [submittingAssignment, setSubmittingAssignment] = useState(false);

  useEffect(() => {
    if (!id) return;
    let mounted = true;

    async function fetchData() {
      try {
        setLoading(true);
        setError('');
        
        // 1. Fetch current branch staff personnel records
        const staffResponse = await api.get<StaffMember[]>(`/api/branches/${id}/staff`);
        
        // 2. Fetch available corporate culinary experts for assignment dropdown
        const expertsResponse = await api.get<ExpertChef[]>('/api/hq/experts');
        
        if (mounted) {
          setStaff(staffResponse.data);
          setExperts(expertsResponse.data);
        }
      } catch (err: unknown) {
        if (mounted) {
          if (axios.isAxiosError(err) && (err.response?.status === 403 || err.response?.status === 404)) {
            navigate('/404', { replace: true });
            return;
          }
          setError(getAxiosErrorMessage(err, 'Unable to synchronize branch personnel data.'));
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    void fetchData();

    return () => {
      mounted = false;
    };
  }, [id, navigate]);

  const handleAssignAuditor = async (): Promise<void> => {
    if (!selectedStaffId || !selectedExpertId) {
      setAssignmentStatus('⚠️ Please select both a staff member and an expert chef.');
      return;
    }

    setSubmittingAssignment(true);
    setAssignmentStatus('');
    try {
      await api.post('/api/hq/assign', {
        auditionId: selectedStaffId, // Maps onto our backend recruitment audit structure
        expertChefId: selectedExpertId
      });
      setAssignmentStatus('🎯 Operational Expert successfully assigned to evaluate this staff node.');
      setSelectedStaffId('');
      setSelectedExpertId('');
    } catch (err: unknown) {
      setAssignmentStatus(getAxiosErrorMessage(err, 'Failed to route expert allocation registry.'));
    } finally {
      setSubmittingAssignment(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading branch personnel..." />;
  if (error) return <Alert type="error">{error}</Alert>;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-brand-warm/40 pb-5">
        <div>
          <h2 className="text-3xl text-text-main font-serif font-semibold tracking-tight">Team Personnel</h2>
          <p className="text-xs text-text-muted mt-1">Branch staff records for tenant node #{id}.</p>
        </div>
      </div>

      {/* 🎯 HQ Corporate Expert Auditor Assignment Drawer Panel */}
      <div className="bg-bg-nude-sidebar/60 p-5 rounded-lg border border-brand-warm/60 max-w-2xl">
        <h3 className="text-sm font-serif font-bold text-text-main uppercase tracking-wide mb-1">Corporate Quality Audit Dispatch</h3>
        <p className="text-xs text-text-muted mb-4">Assign a Head Chef or HQ Inspector to review frontline terminal performance indicators.</p>
        
        <form onSubmit={(e) => { e.preventDefault(); void handleAssignAuditor(); }} className="flex flex-col sm:flex-row gap-3">
          <select
            value={selectedStaffId}
            onChange={(e) => setSelectedStaffId(e.target.value)}
            className="flex-1 px-3 py-2 bg-white border border-brand-warm rounded text-xs text-text-main focus:outline-none focus:border-brand-gold"
          >
            <option value="">-- Select Staff Target --</option>
            {staff.map((member) => (
              <option key={member.id} value={member.id}>{member.name} ({member.role})</option>
            ))}
          </select>

          <select
            value={selectedExpertId}
            onChange={(e) => setSelectedExpertId(e.target.value)}
            className="flex-1 px-3 py-2 bg-white border border-brand-warm rounded text-xs text-text-main focus:outline-none focus:border-brand-gold"
          >
            <option value="">-- Assign Expert Chef --</option>
            {experts.map((exp) => (
              <option key={exp.id} value={exp.id}>
                {exp.name} ({exp.role})
              </option>
            ))}
          </select>

          <button
            type="submit"
            disabled={submittingAssignment}
            className="px-4 py-2 bg-brand-gold text-white font-semibold rounded text-xs hover:bg-[#b08e4f] transition-all disabled:opacity-50 cursor-pointer whitespace-nowrap uppercase tracking-wider shadow-sm"
          >
            {submittingAssignment ? 'Processing...' : 'Deploy Auditor'}
          </button>
        </form>
        {assignmentStatus && (
          <p className="mt-3 text-xs font-medium text-brand-gold tracking-tight">{assignmentStatus}</p>
        )}
      </div>

      {/* Personnel Records Table Grid */}
      <div className="bg-white rounded-lg border border-brand-warm/50 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-bg-nude-sidebar/80 text-text-muted text-[11px] font-bold uppercase tracking-wider border-b border-brand-warm/30">
                <th className="px-6 py-4">Name</th>
                <th className="px-6 py-4">Email</th>
                <th className="px-6 py-4">Role</th>
                <th className="px-6 py-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-warm/20 text-xs text-text-main">
              {staff.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-text-muted">
                    No staff records returned for this branch.
                  </td>
                </tr>
              ) : (
                staff.map((member) => (
                  <tr key={member.id} className="hover:bg-bg-nude-canvas/20 transition-colors">
                    <td className="px-6 py-4 font-medium text-sm text-text-main">{member.name}</td>
                    <td className="px-6 py-4 font-mono text-brand-gold text-[11px]">{member.email}</td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-2 py-0.5 rounded bg-neutral-50 text-brand-gold font-mono text-[10px] font-bold border border-brand-warm/60">
                        {member.role}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <span className={`inline-block w-2 h-2 rounded-full mr-2 ${statusTone(member.status)}`} />
                      <span className="font-medium text-[11px] text-text-muted">{member.status}</span>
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