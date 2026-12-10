import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users,
  CheckCircle2,
  Clock,
  Building2,
  Landmark,
  Search,
  Filter,
  RefreshCw,
  ShieldCheck,
  ShieldAlert,
  MapPin,
  Phone,
  Mail,
  ExternalLink,
  Eye,
  Check,
  X,
  AlertCircle,
  UserX,
  Sparkles,
  ChevronRight,
  Info,
  Trash2
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../assets/components/ui';
import BackToQuickActions from '../assets/components/BackToQuickActions';

interface UserEntity {
  id: string;
  email: string;
  phone: string;
  role: 'ADMIN' | 'BUSINESS' | 'FINANCIAL_INSTITUTION';
  isVerified: boolean;
  isActive: boolean;
  isPilotApproved?: boolean;
  is_approved: boolean;
  createdAt: string;
  updatedAt: string;
  business?: {
    id: string;
    businessName: string;
    ownerName: string;
    businessType: string;
    province: string;
    district: string;
    sector: string;
    cell: string;
    village: string;
    knownPlace?: string;
    latitude: string | number;
    longitude: string | number;
  } | null;
  financialInstitution?: {
    id: string;
    institutionName: string;
    representativeName: string;
    category: string;
    operatingScope: string;
    licenseNumber: string;
    website?: string;
  } | null;
}

interface StatsData {
  total: number;
  approved: number;
  pending: number;
  smes: number;
  financialInstitutions: number;
  admins: number;
}

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<UserEntity[]>([]);
  const [stats, setStats] = useState<StatsData>({
    total: 0,
    approved: 0,
    pending: 0,
    smes: 0,
    financialInstitutions: 0,
    admins: 0
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'APPROVED'>('ALL');
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'BUSINESS' | 'FINANCIAL_INSTITUTION' | 'ADMIN'>('ALL');
  const [selectedUser, setSelectedUser] = useState<UserEntity | null>(null);
  const [userToDelete, setUserToDelete] = useState<UserEntity | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/admin/users');
      if (res && res.success && res.data) {
        setUsers(res.data.users || []);
        if (res.data.stats) {
          setStats(res.data.stats);
        }
      }
    } catch (err: any) {
      console.error('Failed to fetch users:', err);
      showToast('error', err.message || 'Failed to load registered users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const showToast = (type: 'success' | 'error', text: string) => {
    setToastMessage({ type, text });
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  const handleDeleteUser = async () => {
    if (!userToDelete) return;
    setIsDeleting(true);
    try {
      const res = await apiRequest(`/admin/users/${userToDelete.id}`, {
        method: 'DELETE'
      });

      if (res && res.success) {
        showToast('success', `User account (${userToDelete.email}) permanently deleted.`);
        
        // Remove from list
        setUsers((prev) => prev.filter((u) => u.id !== userToDelete.id));

        // Update stats
        setStats((prev) => ({
          ...prev,
          total: Math.max(0, prev.total - 1),
          approved: userToDelete.is_approved ? Math.max(0, prev.approved - 1) : prev.approved,
          pending: !userToDelete.is_approved ? Math.max(0, prev.pending - 1) : prev.pending,
          smes: userToDelete.role === 'BUSINESS' ? Math.max(0, prev.smes - 1) : prev.smes,
          financialInstitutions: userToDelete.role === 'FINANCIAL_INSTITUTION' ? Math.max(0, prev.financialInstitutions - 1) : prev.financialInstitutions,
          admins: userToDelete.role === 'ADMIN' ? Math.max(0, prev.admins - 1) : prev.admins,
        }));

        if (selectedUser?.id === userToDelete.id) {
          setSelectedUser(null);
        }
        setUserToDelete(null);
      }
    } catch (err: any) {
      console.error('Delete user failed:', err);
      showToast('error', err.message || 'Failed to delete user account');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleToggleApproval = async (userId: string, newApprovalState: boolean) => {
    setActionLoadingId(userId);
    try {
      const res = await apiRequest(`/admin/users/${userId}/approve`, {
        method: 'PATCH',
        body: JSON.stringify({ is_approved: newApprovalState })
      });

      if (res && res.success) {
        const actionLabel = newApprovalState ? 'approved' : 'approval revoked';
        showToast('success', `User successfully ${actionLabel}!`);
        
        // Update local state smoothly
        setUsers((prev) =>
          prev.map((u) =>
            u.id === userId
              ? { ...u, is_approved: newApprovalState, isPilotApproved: newApprovalState }
              : u
          )
        );

        // Update stats
        setStats((prev) => ({
          ...prev,
          approved: newApprovalState ? prev.approved + 1 : Math.max(0, prev.approved - 1),
          pending: newApprovalState ? Math.max(0, prev.pending - 1) : prev.pending + 1
        }));

        if (selectedUser && selectedUser.id === userId) {
          setSelectedUser((prev) =>
            prev ? { ...prev, is_approved: newApprovalState, isPilotApproved: newApprovalState } : null
          );
        }
      }
    } catch (err: any) {
      console.error('Approval update failed:', err);
      showToast('error', err.message || 'Failed to update approval status');
    } finally {
      setActionLoadingId(null);
    }
  };

  // Filter users based on query and filters
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      // Status filter
      if (statusFilter === 'APPROVED' && !u.is_approved) return false;
      if (statusFilter === 'PENDING' && u.is_approved) return false;

      // Role filter
      if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const emailMatch = u.email.toLowerCase().includes(q);
        const phoneMatch = u.phone.toLowerCase().includes(q);
        const bizNameMatch = u.business?.businessName?.toLowerCase().includes(q) || false;
        const ownerMatch = u.business?.ownerName?.toLowerCase().includes(q) || false;
        const districtMatch = u.business?.district?.toLowerCase().includes(q) || false;
        const fiNameMatch = u.financialInstitution?.institutionName?.toLowerCase().includes(q) || false;
        const repNameMatch = u.financialInstitution?.representativeName?.toLowerCase().includes(q) || false;
        const licenseMatch = u.financialInstitution?.licenseNumber?.toLowerCase().includes(q) || false;

        return (
          emailMatch ||
          phoneMatch ||
          bizNameMatch ||
          ownerMatch ||
          districtMatch ||
          fiNameMatch ||
          repNameMatch ||
          licenseMatch
        );
      }

      return true;
    });
  }, [users, statusFilter, roleFilter, searchQuery]);

  return (
    <div className="space-y-5 pb-12">
      {/* Toast */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            className={`fixed right-5 top-5 z-[90] flex items-center gap-3 px-4 py-3 text-sm font-semibold text-white shadow-modal ${
              toastMessage.type === 'success' ? 'bg-success' : 'bg-danger'
            }`}
          >
            {toastMessage.type === 'success' ? <CheckCircle2 className="h-5 w-5" /> : <AlertCircle className="h-5 w-5" />}
            <span>{toastMessage.text}</span>
            <button onClick={() => setToastMessage(null)} className="ml-2 text-white/70 hover:text-white" aria-label="Dismiss">
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===== Title bar ===== */}
      <div className="cell-panel flex flex-col items-stretch !border-brand-strong sm:flex-row">
        <div className="flex flex-1 items-center gap-3 bg-brand-strong px-5 py-4 text-white">
          <BackToQuickActions />
          <ShieldCheck className="h-6 w-6 shrink-0" />
          <div className="min-w-0">
            <h1 className="text-xl font-bold !text-white">User approvals</h1>
            <p className="text-sm text-white/80">Review and approve SME registrations and financial institution onboarding.</p>
          </div>
        </div>
        <div className="flex items-stretch bg-brand-strong">
          <button
            onClick={fetchUsers}
            disabled={loading}
            className="cell-btn cell-btn-white flex-1 border-l border-white/40 disabled:opacity-60"
          >
            <RefreshCw className={loading ? 'animate-spin' : ''} /> {loading ? 'Loading…' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* ===== Overview ===== */}
      <section className="cell-panel">
        <div className="cell-title">
          <h2>Accounts overview</h2>
          <small>{stats.total} registered</small>
        </div>
        <div className="cell-stats lg:!grid-cols-5">
          <div>
            <div className="stat-head"><Users className="h-4 w-4" /> Total users</div>
            <div className="stat-value">{stats.total}</div>
            <div className="stat-hint">All accounts</div>
          </div>
          <div>
            <div className="stat-head"><Clock className="h-4 w-4" /> Pending review</div>
            <div className={`stat-value ${stats.pending > 0 ? 'text-warning' : ''}`}>{stats.pending}</div>
            <div className="stat-hint">Need your action</div>
          </div>
          <div>
            <div className="stat-head"><CheckCircle2 className="h-4 w-4" /> Approved</div>
            <div className="stat-value text-success">{stats.approved}</div>
            <div className="stat-hint">Full access</div>
          </div>
          <div>
            <div className="stat-head"><Building2 className="h-4 w-4" /> SME businesses</div>
            <div className="stat-value text-brand">{stats.smes}</div>
            <div className="stat-hint">Enterprises</div>
          </div>
          <div>
            <div className="stat-head"><Landmark className="h-4 w-4" /> Credit lenders</div>
            <div className="stat-value text-brand">{stats.financialInstitutions}</div>
            <div className="stat-hint">Institutions</div>
          </div>
        </div>
      </section>

      {/* ===== Users ===== */}
      <section className="cell-panel">
        <div className="cell-title">
          <h2>Registered users ({filteredUsers.length})</h2>
          <small>Details · approve · revoke · delete per row</small>
        </div>

        {/* Status tabs as cells */}
        <div className="grid grid-cols-3 border-b border-slate-400">
          {[
            { id: 'ALL' as const, label: `All (${users.length})`, active: 'bg-brand text-white' },
            { id: 'PENDING' as const, label: `Pending (${stats.pending})`, active: 'bg-warning text-white' },
            { id: 'APPROVED' as const, label: `Approved (${stats.approved})`, active: 'bg-success text-white' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`min-h-11 border-r border-slate-300 text-sm font-semibold transition last:border-r-0 ${
                statusFilter === tab.id ? tab.active : 'bg-white text-slate-700 hover:bg-brand-soft hover:text-brand-strong'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="cell-toolbar">
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, email, phone, business, license or district…"
              className="w-full pl-9 pr-9"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-ink"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <select value={roleFilter} onChange={(e: any) => setRoleFilter(e.target.value)} className="w-56 px-3">
            <option value="ALL">All roles</option>
            <option value="BUSINESS">SME businesses</option>
            <option value="FINANCIAL_INSTITUTION">Financial institutions</option>
            <option value="ADMIN">Admins</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="cell-table min-w-[980px]">
            <thead>
              <tr>
                <th>User / contact</th>
                <th>Entity & role</th>
                <th>Category & location</th>
                <th>Status</th>
                <th>Registered</th>
                <th className="text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-14 text-center">
                    <div className="inline-flex flex-col items-center gap-3">
                      <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-brand border-t-transparent" />
                      <span className="text-sm font-semibold text-slate-500">Loading registered users…</span>
                    </div>
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-14 text-center">
                    <UserX className="mx-auto h-9 w-9 text-slate-300" />
                    <p className="mt-2 font-semibold text-slate-600">No users match your filters</p>
                    <p className="text-sm text-slate-500">Clear the search or switch the status tab.</p>
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => {
                  const isApproved = u.is_approved || u.isPilotApproved;
                  const isSme = u.role === 'BUSINESS';
                  const isFi = u.role === 'FINANCIAL_INSTITUTION';
                  const isAdmin = u.role === 'ADMIN';
                  const entityName = isSme
                    ? u.business?.businessName || 'Business profile'
                    : isFi
                    ? u.financialInstitution?.institutionName || 'Financial entity'
                    : 'System administrator';
                  const principalName = isSme ? u.business?.ownerName : isFi ? u.financialInstitution?.representativeName : 'Elevata Admin';
                  const locationSummary = isSme
                    ? [u.business?.district, u.business?.province].filter(Boolean).join(', ') || '—'
                    : isFi
                    ? u.financialInstitution?.operatingScope || 'National scope'
                    : 'HQ';

                  return (
                    <tr key={u.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <span
                            className={`flex size-9 shrink-0 items-center justify-center text-xs font-bold ${
                              isAdmin ? 'bg-purple-100 text-purple-700' : 'bg-brand-soft text-brand-strong'
                            }`}
                          >
                            {(principalName || u.email).substring(0, 2).toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <div className="truncate font-semibold">{principalName || 'Registered user'}</div>
                            <div className="flex items-center gap-1 truncate text-xs text-slate-500">
                              <Mail className="h-3 w-3 shrink-0" /> {u.email}
                            </div>
                            <div className="flex items-center gap-1 text-xs text-slate-500">
                              <Phone className="h-3 w-3 shrink-0" /> {u.phone}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="font-semibold">{entityName}</div>
                        <div className="mt-1">
                          {isAdmin && <StatusBadge label="Admin" tone="neutral" size="sm" icon={ShieldCheck} className="!border-purple-200 !bg-purple-50 !text-purple-700" />}
                          {isSme && <StatusBadge label="SME business" tone="brand" size="sm" icon={Building2} />}
                          {isFi && <StatusBadge label="Financial institution" tone="brand" size="sm" icon={Landmark} />}
                        </div>
                      </td>
                      <td>
                        <div className="font-medium">
                          {isSme
                            ? u.business?.businessType || 'General business'
                            : isFi
                            ? u.financialInstitution?.category || 'Credit provider'
                            : 'System access'}
                        </div>
                        <div className="flex items-center gap-1 text-xs text-slate-500">
                          <MapPin className="h-3 w-3 shrink-0" /> {locationSummary}
                        </div>
                      </td>
                      <td>
                        {isApproved ? (
                          <StatusBadge status="approved" label="Approved" size="sm" />
                        ) : (
                          <StatusBadge status="pending" label="Pending approval" size="sm" />
                        )}
                      </td>
                      <td className="whitespace-nowrap font-mono text-sm">
                        {u.createdAt ? new Date(u.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                      </td>
                      <td className="text-center">
                        <div className="inline-flex">
                          <button
                            onClick={() => setSelectedUser(u)}
                            className="cell-btn cell-btn-primary cell-btn-sm"
                            title="View registration details"
                          >
                            <Eye /> Details
                          </button>
                          {isAdmin ? (
                            <span className="cell-btn cell-btn-sm bg-slate-100 text-slate-500">Super admin</span>
                          ) : isApproved ? (
                            <button
                              onClick={() => handleToggleApproval(u.id, false)}
                              disabled={actionLoadingId === u.id}
                              className="cell-btn cell-btn-sm bg-danger-soft text-danger hover:bg-danger hover:text-white disabled:opacity-50"
                              title="Revoke access"
                            >
                              {actionLoadingId === u.id ? <RefreshCw className="animate-spin" /> : <X />} Revoke
                            </button>
                          ) : (
                            <button
                              onClick={() => handleToggleApproval(u.id, true)}
                              disabled={actionLoadingId === u.id}
                              className="cell-btn cell-btn-sm bg-success text-white hover:bg-success-hover disabled:opacity-50"
                              title="Approve for full access"
                            >
                              {actionLoadingId === u.id ? <RefreshCw className="animate-spin" /> : <Check />} Approve
                            </button>
                          )}
                          {currentUser?.id !== u.id && (
                            <button
                              onClick={() => setUserToDelete(u)}
                              disabled={actionLoadingId === u.id || isDeleting}
                              className="cell-btn cell-btn-danger cell-btn-sm disabled:opacity-40"
                              title="Delete user account"
                              aria-label="Delete user account"
                            >
                              <Trash2 />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Slide-over User Detail Modal */}
      <AnimatePresence>
        {selectedUser && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-slate-900/60 p-4 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="square-cells relative w-full max-w-2xl overflow-hidden border border-brand-strong border-t-4 bg-white p-6 shadow-modal sm:p-8"
            >
              {/* Close Button */}
              <button
                onClick={() => setSelectedUser(null)}
                className="absolute right-5 top-5 flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-800 transition"
              >
                <X className="h-4 w-4" />
              </button>

              {/* Modal Header */}
              <div className="flex items-start gap-4 pr-8">
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-base font-bold ${
                    selectedUser.role === 'ADMIN'
                      ? 'bg-purple-100 text-purple-700'
                      : selectedUser.role === 'FINANCIAL_INSTITUTION'
                      ? 'bg-brand-soft text-brand-strong'
                      : 'bg-brand-soft text-brand-strong'
                  }`}
                >
                  {(
                    selectedUser.business?.businessName ||
                    selectedUser.financialInstitution?.institutionName ||
                    selectedUser.email
                  )
                    .substring(0, 2)
                    .toUpperCase()}
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-900 font-heading">
                    {selectedUser.business?.businessName ||
                      selectedUser.financialInstitution?.institutionName ||
                      'User Account Details'}
                  </h2>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-bold text-slate-500">{selectedUser.email}</span>
                    <span className="text-slate-300">•</span>
                    <span className="font-bold text-slate-500">{selectedUser.phone}</span>
                  </div>
                </div>
              </div>

              {/* Status Banner inside modal */}
              <div className="mt-6 flex items-center justify-between rounded-2xl border p-4 bg-slate-50">
                <div className="flex items-center gap-3">
                  {selectedUser.is_approved ? (
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600">
                      <CheckCircle2 className="h-5 w-5" />
                    </div>
                  ) : (
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
                      <Clock className="h-5 w-5" />
                    </div>
                  )}
                  <div>
                    <div className="text-xs font-bold text-slate-900">
                      {selectedUser.is_approved ? 'Full Platform Access Enabled' : 'Pending Administrative Approval'}
                    </div>
                    <div className="text-xs text-slate-500">
                      {selectedUser.is_approved
                        ? 'This user can log in and access all workspace tools without restrictions.'
                        : 'Currently restricted to pilot holding screen upon login.'}
                    </div>
                  </div>
                </div>

                {selectedUser.role !== 'ADMIN' && (
                  <button
                    onClick={() => handleToggleApproval(selectedUser.id, !selectedUser.is_approved)}
                    disabled={actionLoadingId === selectedUser.id}
                    className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition shadow-sm ${
                      selectedUser.is_approved
                        ? 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                        : 'bg-brand text-white hover:bg-brand-hover'
                    }`}
                  >
                    {actionLoadingId === selectedUser.id ? (
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                    ) : selectedUser.is_approved ? (
                      <>
                        <X className="h-4 w-4" />
                        <span>Revoke Access</span>
                      </>
                    ) : (
                      <>
                        <Check className="h-4 w-4 stroke-[3]" />
                        <span>Approve User</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* Detailed Breakdown */}
              <div className="mt-6 space-y-5">
                {/* SME Specific Details */}
                {selectedUser.business && (
                  <div className="space-y-4">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      SME Enterprise Details
                    </h3>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                        <span className="text-xs font-bold text-slate-400 uppercase">Owner / Representative</span>
                        <div className="mt-1 font-bold text-slate-900">{selectedUser.business.ownerName}</div>
                      </div>
                      <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                        <span className="text-xs font-bold text-slate-400 uppercase">Business Category</span>
                        <div className="mt-1 font-bold text-slate-900">{selectedUser.business.businessType}</div>
                      </div>
                    </div>

                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 pt-2">
                      Geographic Location Breakdown
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                      <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                        <span className="text-xs font-bold text-slate-400 uppercase">Province</span>
                        <div className="mt-1 font-bold text-slate-900">{selectedUser.business.province}</div>
                      </div>
                      <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                        <span className="text-xs font-bold text-slate-400 uppercase">District</span>
                        <div className="mt-1 font-bold text-slate-900">{selectedUser.business.district}</div>
                      </div>
                      <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                        <span className="text-xs font-bold text-slate-400 uppercase">Sector</span>
                        <div className="mt-1 font-bold text-slate-900">{selectedUser.business.sector}</div>
                      </div>
                      <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                        <span className="text-xs font-bold text-slate-400 uppercase">Cell</span>
                        <div className="mt-1 font-bold text-slate-900">{selectedUser.business.cell}</div>
                      </div>
                      <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                        <span className="text-xs font-bold text-slate-400 uppercase">Village</span>
                        <div className="mt-1 font-bold text-slate-900">{selectedUser.business.village}</div>
                      </div>
                      <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                        <span className="text-xs font-bold text-slate-400 uppercase">Landmark</span>
                        <div className="mt-1 font-bold text-slate-900">{selectedUser.business.knownPlace || 'None specified'}</div>
                      </div>
                    </div>

                    <div className="rounded-xl border border-brand-line bg-brand-soft/40 p-3 text-xs flex items-center justify-between">
                      <div className="flex items-center gap-2 text-slate-700">
                        <MapPin className="h-4 w-4 text-brand" />
                        <span>
                          <strong>GPS Coordinates:</strong> {selectedUser.business.latitude}, {selectedUser.business.longitude}
                        </span>
                      </div>
                      <a
                        href={`https://www.google.com/maps?q=${selectedUser.business.latitude},${selectedUser.business.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-1 text-xs font-bold text-brand hover:underline"
                      >
                        <span>Open Map</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                )}

                {/* Financial Institution Specific Details */}
                {selectedUser.financialInstitution && (
                  <div className="space-y-4">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Financial Institution Profile
                    </h3>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                        <span className="text-xs font-bold text-slate-400 uppercase">Official Representative</span>
                        <div className="mt-1 font-bold text-slate-900">
                          {selectedUser.financialInstitution.representativeName}
                        </div>
                      </div>
                      <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                        <span className="text-xs font-bold text-slate-400 uppercase">Category</span>
                        <div className="mt-1 font-bold text-slate-900">
                          {selectedUser.financialInstitution.category}
                        </div>
                      </div>
                      <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                        <span className="text-xs font-bold text-slate-400 uppercase">License Number</span>
                        <div className="mt-1 font-bold text-slate-900">
                          {selectedUser.financialInstitution.licenseNumber}
                        </div>
                      </div>
                      <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                        <span className="text-xs font-bold text-slate-400 uppercase">Operating Scope</span>
                        <div className="mt-1 font-bold text-slate-900">
                          {selectedUser.financialInstitution.operatingScope}
                        </div>
                      </div>
                    </div>

                    {selectedUser.financialInstitution.website && (
                      <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs flex items-center justify-between">
                        <span className="text-slate-600 font-medium">Institution Website:</span>
                        <a
                          href={selectedUser.financialInstitution.website}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1 font-bold text-brand hover:underline"
                        >
                          <span>{selectedUser.financialInstitution.website}</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-5">
                {currentUser?.id !== selectedUser.id ? (
                  <button
                    onClick={() => {
                      const user = selectedUser;
                      setSelectedUser(null);
                      setUserToDelete(user);
                    }}
                    className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 transition"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete User Account</span>
                  </button>
                ) : (
                  <div />
                )}

                <button
                  onClick={() => setSelectedUser(null)}
                  className="rounded-xl border border-slate-200 px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
                >
                  Close Window
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete User Confirmation Modal */}
      <AnimatePresence>
        {userToDelete && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-slate-900/60 p-4 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="square-cells relative w-full max-w-md overflow-hidden border border-danger border-t-4 bg-white p-6 shadow-modal"
            >
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
                  <AlertCircle className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 font-heading">
                    Delete User Account?
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                    This action is permanent and cannot be undone. All related profiles (such as enterprise business details, financial institution records, and credentials) will be permanently erased.
                  </p>
                </div>
              </div>

              {/* User details summary card */}
              <div className="mt-4 rounded-2xl border border-slate-100 bg-slate-50 p-3.5 text-xs">
                <div className="font-bold text-slate-900">
                  {userToDelete.business?.businessName ||
                    userToDelete.financialInstitution?.institutionName ||
                    userToDelete.business?.ownerName ||
                    userToDelete.financialInstitution?.representativeName ||
                    'Registered Account'}
                </div>
                <div className="mt-1 flex items-center gap-2 text-slate-500">
                  <span>{userToDelete.email}</span>
                  <span>•</span>
                  <span className="font-bold text-slate-700">{userToDelete.role}</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-6 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setUserToDelete(null)}
                  disabled={isDeleting}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleDeleteUser}
                  disabled={isDeleting}
                  className="flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-rose-700 transition disabled:opacity-50"
                >
                  {isDeleting ? (
                    <>
                      <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      <span>Deleting...</span>
                    </>
                  ) : (
                    <>
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete User</span>
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
