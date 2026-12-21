import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { Search } from 'lucide-react';

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('analytics');
  const [analytics, setAnalytics] = useState(null);
  const [users, setUsers] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [policy, setPolicy] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);

  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('');

  const [staffModalOpen, setStaffModalOpen] = useState(false);
  const [staffForm, setStaffForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'doctor',
    departmentId: '',
    specialization: '',
    roomNumber: 'Room 101',
    consultationFee: 80,
  });

  const fetchData = async () => {
    try {
      const [analyticsRes, usersRes, auditRes, policyRes, deptRes] = await Promise.all([
        api.get('/admin/analytics'),
        api.get(`/admin/users?search=${userSearch}&role=${userRoleFilter}`),
        api.get('/admin/audit-logs'),
        api.get('/admin/policy'),
        api.get('/departments'),
      ]);

      if (analyticsRes.data.success) setAnalytics(analyticsRes.data.analytics);
      if (usersRes.data.success) setUsers(usersRes.data.users);
      if (auditRes.data.success) setAuditLogs(auditRes.data.logs);
      if (policyRes.data.success) setPolicy(policyRes.data.policy);
      if (deptRes.data.success) {
        setDepartments(deptRes.data.departments);
        if (deptRes.data.departments.length > 0 && !staffForm.departmentId) {
          setStaffForm((prev) => ({ ...prev, departmentId: deptRes.data.departments[0]._id }));
        }
      }
    } catch (err) {
      console.error(err);
      toast.error('Could not load administration data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [userSearch, userRoleFilter]);

  const handleToggleStatus = async (userId) => {
    try {
      const res = await api.patch(`/admin/users/${userId}/toggle-status`);
      if (res.data.success) {
        toast.success(res.data.message);
        fetchData();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update account status.');
    }
  };

  const handleCreateStaff = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/admin/staff', staffForm);
      if (res.data.success) {
        toast.success(`Staff account (${staffForm.role}) created.`);
        setStaffModalOpen(false);
        setStaffForm({
          name: '',
          email: '',
          password: '',
          role: 'doctor',
          departmentId: departments[0]?._id || '',
          specialization: '',
          roomNumber: 'Room 101',
          consultationFee: 80,
        });
        fetchData();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not create staff account.');
    }
  };

  const handleSavePolicy = async (e) => {
    e.preventDefault();
    try {
      const res = await api.put('/admin/policy', policy);
      if (res.data.success) toast.success('Policy saved.');
    } catch {
      toast.error('Could not save policy.');
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 text-sm text-ink-muted">
        Loading administration console...
      </div>
    );
  }

  const tabs = [
    { key: 'analytics', label: 'Overview' },
    { key: 'users', label: 'Users and staff' },
    { key: 'policy', label: 'Queue policy' },
    { key: 'audit', label: 'Audit log' },
  ];

  const totalVisits = analytics?.distribution?.totalVisits || 0;
  const appointmentPct =
    totalVisits > 0 ? Math.round((analytics.distribution.appointment / totalVisits) * 100) : 0;
  const walkInPct =
    totalVisits > 0 ? Math.round((analytics.distribution.walkIn / totalVisits) * 100) : 0;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-semibold text-ink tracking-[-0.02em]">
            Administration
          </h1>
          <p className="text-sm text-ink-secondary">
            Daily clinic flow, staff accounts, queue rules, and activity logs.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setStaffModalOpen(true)}
          className="cf-btn-primary shrink-0"
        >
          Add staff account
        </button>
      </div>

      {/* Underline tabs */}
      <div className="flex gap-6 border-b border-line overflow-x-auto" role="tablist">
        {tabs.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.key)}
              className={`pb-3 text-sm font-medium border-b-2 -mb-px whitespace-nowrap transition-colors ${
                active
                  ? 'border-wayfinding-600 text-ink'
                  : 'border-transparent text-ink-muted hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Overview Tab */}
      {activeTab === 'analytics' && analytics && (
        <div className="space-y-8">
          <dl className="cf-panel grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-line overflow-hidden">
            <div className="p-6 space-y-1">
              <dt className="text-xs text-ink-muted">Today’s appointments</dt>
              <dd className="text-3xl font-semibold text-ink num-tabular">
                {analytics.appointments.total}
              </dd>
              <p className="text-xs text-ink-secondary num-tabular">
                {analytics.appointments.checkedIn} checked in
              </p>
            </div>

            <div className="p-6 space-y-1">
              <dt className="text-xs text-ink-muted">Waiting now</dt>
              <dd className="text-3xl font-semibold text-wayfinding-700 num-tabular">
                {analytics.queue.waiting}
              </dd>
              <p className="text-xs text-triage-urgent num-tabular">
                {analytics.queue.urgent} urgent, {analytics.queue.emergency} emergency
              </p>
            </div>

            <div className="p-6 space-y-1">
              <dt className="text-xs text-ink-muted">In consultation</dt>
              <dd className="text-3xl font-semibold text-clear num-tabular">
                {analytics.queue.inConsultation}
              </dd>
              <p className="text-xs text-ink-secondary num-tabular">
                {analytics.queue.completed} completed today
              </p>
            </div>

            <div className="p-6 space-y-1">
              <dt className="text-xs text-ink-muted">Average wait</dt>
              <dd className="text-3xl font-semibold text-ink num-tabular">
                {analytics.performance.averageWaitMinutes} min
              </dd>
              <p className="text-xs text-ink-secondary">
                From completed visits
              </p>
            </div>
          </dl>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <section className="lg:col-span-7 cf-panel p-6 space-y-5">
              <h2 className="text-base font-semibold text-ink">
                Appointments compared to walk-ins
              </h2>
              <div className="space-y-4 text-sm">
                <div className="space-y-1.5">
                  <div className="flex justify-between gap-4">
                    <span className="text-ink-secondary">Scheduled appointments</span>
                    <span className="font-medium text-ink num-tabular">
                      {analytics.distribution.appointment} ({appointmentPct}%)
                    </span>
                  </div>
                  <div className="w-full bg-subtle rounded-full h-2.5 overflow-hidden">
                    <div
                      className="bg-wayfinding-600 h-2.5 rounded-full"
                      style={{ width: `${appointmentPct}%` }}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between gap-4">
                    <span className="text-ink-secondary">Walk-ins</span>
                    <span className="font-medium text-ink num-tabular">
                      {analytics.distribution.walkIn} ({walkInPct}%)
                    </span>
                  </div>
                  <div className="w-full bg-subtle rounded-full h-2.5 overflow-hidden">
                    <div
                      className="bg-ink h-2.5 rounded-full"
                      style={{ width: `${walkInPct}%` }}
                    />
                  </div>
                </div>
              </div>
            </section>

            <section className="lg:col-span-5 cf-panel p-6 space-y-4">
              <h2 className="text-base font-semibold text-ink">Clinic capacity</h2>
              <dl className="divide-y divide-line text-sm">
                <div className="py-3 flex justify-between">
                  <dt className="text-ink-secondary">Active doctors</dt>
                  <dd className="font-semibold text-ink num-tabular">
                    {analytics.resources.activeDoctors}
                  </dd>
                </div>
                <div className="py-3 flex justify-between">
                  <dt className="text-ink-secondary">Departments</dt>
                  <dd className="font-semibold text-ink num-tabular">
                    {analytics.resources.departments}
                  </dd>
                </div>
                <div className="py-3 flex justify-between">
                  <dt className="text-ink-secondary">Registered patients</dt>
                  <dd className="font-semibold text-ink num-tabular">
                    {analytics.resources.registeredPatients}
                  </dd>
                </div>
              </dl>
            </section>
          </div>
        </div>
      )}

      {/* Users Tab */}
      {activeTab === 'users' && (
        <div className="cf-panel overflow-hidden">
          <div className="p-4 border-b border-line flex flex-col sm:flex-row gap-3 justify-between">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                aria-label="Search users"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search name or email"
                className="cf-input pl-9"
              />
            </div>

            <select
              aria-label="Filter by role"
              value={userRoleFilter}
              onChange={(e) => setUserRoleFilter(e.target.value)}
              className="cf-input w-full sm:w-44"
            >
              <option value="">All roles</option>
              <option value="patient">Patient</option>
              <option value="doctor">Doctor</option>
              <option value="receptionist">Receptionist</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead className="bg-canvas text-ink-muted text-xs font-medium border-b border-line">
                <tr>
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3">Email</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-canvas/50 transition-colors">
                    <td className="px-5 py-3.5 font-medium text-ink">{u.name}</td>
                    <td className="px-5 py-3.5 text-ink-secondary">{u.email}</td>
                    <td className="px-5 py-3.5 capitalize text-ink-secondary">{u.role}</td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-control text-xs font-medium border ${
                          u.accountStatus === 'active'
                            ? 'bg-clear-bg text-clear border-clear-border'
                            : 'bg-triage-emergencyBg text-triage-emergency border-triage-emergencyBorder'
                        }`}
                      >
                        {u.accountStatus}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(u._id)}
                        className="text-xs font-medium text-wayfinding-700 hover:underline"
                      >
                        {u.accountStatus === 'active' ? 'Suspend' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Policy Tab */}
      {activeTab === 'policy' && policy && (
        <form onSubmit={handleSavePolicy} className="cf-panel p-6 sm:p-8 max-w-2xl space-y-5">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-ink">Clinic queue policy</h2>
            <p className="text-sm text-ink-secondary">
              Defaults used across scheduling, wait estimates, and public notices.
            </p>
          </div>

          <div>
            <label htmlFor="policy-name" className="cf-label">Clinic display name</label>
            <input
              id="policy-name"
              type="text"
              value={policy.clinicName || ''}
              onChange={(e) => setPolicy({ ...policy, clinicName: e.target.value })}
              className="cf-input"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="policy-slot" className="cf-label">Default slot length (minutes)</label>
              <input
                id="policy-slot"
                type="number"
                value={policy.defaultSlotDurationMinutes || 20}
                onChange={(e) =>
                  setPolicy({ ...policy, defaultSlotDurationMinutes: Number(e.target.value) })
                }
                className="cf-input num-tabular"
              />
            </div>

            <div>
              <label htmlFor="policy-wait" className="cf-label">Long wait alert (minutes)</label>
              <input
                id="policy-wait"
                type="number"
                value={policy.longWaitThresholdMinutes || 45}
                onChange={(e) =>
                  setPolicy({ ...policy, longWaitThresholdMinutes: Number(e.target.value) })
                }
                className="cf-input num-tabular"
              />
            </div>
          </div>

          <div>
            <label htmlFor="policy-emergency" className="cf-label">Emergency notice text</label>
            <textarea
              id="policy-emergency"
              rows={3}
              value={policy.emergencyInstructions || ''}
              onChange={(e) => setPolicy({ ...policy, emergencyInstructions: e.target.value })}
              className="cf-input"
            />
          </div>

          <button type="submit" className="cf-btn-primary">
            Save policy
          </button>
        </form>
      )}

      {/* Audit Log Tab */}
      {activeTab === 'audit' && (
        <div className="cf-panel overflow-hidden">
          <div className="px-5 py-4 border-b border-line flex items-baseline justify-between gap-4">
            <h2 className="text-base font-semibold text-ink">Activity log</h2>
            <span className="text-xs text-ink-muted num-tabular">{auditLogs.length} entries</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead className="bg-canvas text-ink-muted text-xs font-medium border-b border-line">
                <tr>
                  <th className="px-5 py-3">Time</th>
                  <th className="px-5 py-3">Action</th>
                  <th className="px-5 py-3">Actor</th>
                  <th className="px-5 py-3">Record</th>
                  <th className="px-5 py-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {auditLogs.map((log) => (
                  <tr key={log._id} className="hover:bg-canvas/50 transition-colors">
                    <td className="px-5 py-3.5 text-xs text-ink-muted num-tabular whitespace-nowrap">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td className="px-5 py-3.5 text-xs font-semibold text-ink whitespace-nowrap">
                      {log.action}
                    </td>
                    <td className="px-5 py-3.5 text-xs">
                      <span className="font-medium text-ink">{log.actorId?.name || 'System'}</span>{' '}
                      <span className="text-ink-muted">({log.actorRole})</span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-ink-secondary num-tabular whitespace-nowrap">
                      {log.targetType} {log.targetId.slice(-6)}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-ink-muted max-w-xs truncate">
                      {JSON.stringify(log.metadata || {})}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Staff Modal */}
      {staffModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-staff-title"
        >
          <div className="bg-surface border border-line max-w-lg w-full rounded-panel p-6 sm:p-7 space-y-5 shadow-xl max-h-[92vh] overflow-y-auto">
            <div className="space-y-1">
              <h3 id="add-staff-title" className="text-lg font-semibold text-ink">
                Add staff account
              </h3>
              <p className="text-sm text-ink-secondary">
                Create a login for a doctor, receptionist, or administrator.
              </p>
            </div>

            <form onSubmit={handleCreateStaff} className="space-y-4">
              <div>
                <label htmlFor="staff-name" className="cf-label">Full name</label>
                <input
                  id="staff-name"
                  type="text"
                  required
                  value={staffForm.name}
                  onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })}
                  placeholder="Dr. Amanda Smith"
                  className="cf-input"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="staff-email" className="cf-label">Email address</label>
                  <input
                    id="staff-email"
                    type="email"
                    required
                    value={staffForm.email}
                    onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
                    placeholder="amanda@careflow.com"
                    className="cf-input"
                  />
                </div>
                <div>
                  <label htmlFor="staff-password" className="cf-label">Temporary password</label>
                  <input
                    id="staff-password"
                    type="password"
                    required
                    value={staffForm.password}
                    onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })}
                    placeholder="Set initial password"
                    className="cf-input"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="staff-role" className="cf-label">Role</label>
                <select
                  id="staff-role"
                  value={staffForm.role}
                  onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })}
                  className="cf-input"
                >
                  <option value="doctor">Doctor</option>
                  <option value="receptionist">Receptionist</option>
                  <option value="admin">Administrator</option>
                </select>
              </div>

              {staffForm.role === 'doctor' && (
                <div className="space-y-4 pt-3 border-t border-line">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="staff-dept" className="cf-label">Department</label>
                      <select
                        id="staff-dept"
                        value={staffForm.departmentId}
                        onChange={(e) => setStaffForm({ ...staffForm, departmentId: e.target.value })}
                        className="cf-input"
                      >
                        {departments.map((d) => (
                          <option key={d._id} value={d._id}>{d.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="staff-spec" className="cf-label">Specialty</label>
                      <input
                        id="staff-spec"
                        type="text"
                        required
                        value={staffForm.specialization}
                        onChange={(e) => setStaffForm({ ...staffForm, specialization: e.target.value })}
                        placeholder="Pediatric Cardiology"
                        className="cf-input"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="staff-room" className="cf-label">Room</label>
                      <input
                        id="staff-room"
                        type="text"
                        value={staffForm.roomNumber}
                        onChange={(e) => setStaffForm({ ...staffForm, roomNumber: e.target.value })}
                        className="cf-input"
                      />
                    </div>
                    <div>
                      <label htmlFor="staff-fee" className="cf-label">Fee ($)</label>
                      <input
                        id="staff-fee"
                        type="number"
                        value={staffForm.consultationFee}
                        onChange={(e) =>
                          setStaffForm({ ...staffForm, consultationFee: Number(e.target.value) })
                        }
                        className="cf-input num-tabular"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setStaffModalOpen(false)}
                  className="cf-btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="cf-btn-primary">
                  Create account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
