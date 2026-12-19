import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import {
  Activity,
  Users,
  Shield,
  Stethoscope,
  Building,
  CheckCircle2,
  Clock,
  AlertTriangle,
  UserPlus,
  Settings,
  FileText,
  Search,
  Filter,
  Flame,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('analytics'); // 'analytics', 'users', 'policy', 'audit'
  const [analytics, setAnalytics] = useState(null);
  const [users, setUsers] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [policy, setPolicy] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);

  // User search/filter
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('');

  // Staff creation modal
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
      toast.error('Failed to load administrative console data');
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
      toast.error(err.response?.data?.message || 'Failed to update user status');
    }
  };

  const handleCreateStaff = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/admin/staff', staffForm);
      if (res.data.success) {
        toast.success(`Staff account (${staffForm.role}) created successfully!`);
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
      toast.error(err.response?.data?.message || 'Failed to create staff account');
    }
  };

  const handleSavePolicy = async (e) => {
    e.preventDefault();
    try {
      const res = await api.put('/admin/policy', policy);
      if (res.data.success) {
        toast.success('Clinic queue policy updated');
      }
    } catch (err) {
      toast.error('Failed to save policy');
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 flex justify-center">
        <div className="w-10 h-10 border-4 border-teal-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm">
        <div>
          <span className="text-xs font-bold text-teal-600 uppercase tracking-wider">
            Executive Hospital Administration
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-navy-900">
            CareFlow Admin Console
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Operational intelligence, staff authorizations, clinic queue policies, and security audit logs.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setStaffModalOpen(true)}
          className="inline-flex items-center gap-2 px-5 py-3 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs sm:text-sm rounded-xl shadow-md shadow-teal-600/30 transition shrink-0"
        >
          <UserPlus className="w-4 h-4" />
          <span>Provision Staff Account</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 pb-2 gap-3 text-xs font-bold">
        {[
          { key: 'analytics', label: 'Operational Analytics', icon: Activity },
          { key: 'users', label: 'User & Staff Management', icon: Users },
          { key: 'policy', label: 'Queue Policies', icon: Settings },
          { key: 'audit', label: 'Audit Trail Logs', icon: FileText },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-4 py-2 rounded-xl transition flex items-center gap-2 ${
                activeTab === tab.key
                  ? 'bg-teal-50 text-teal-800 border border-teal-200 shadow-xs'
                  : 'text-slate-500 hover:text-navy-900 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-4 h-4 text-teal-600" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: OPERATIONAL ANALYTICS */}
      {activeTab === 'analytics' && analytics && (
        <div className="space-y-6">
          {/* Key Metrics Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
              <span className="text-xs font-bold text-slate-400 uppercase">Today's Appointments</span>
              <p className="text-3xl font-black text-navy-900">{analytics.appointments.total}</p>
              <span className="text-[11px] text-teal-600 font-semibold">
                {analytics.appointments.checkedIn} Checked-in
              </span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
              <span className="text-xs font-bold text-slate-400 uppercase">Currently Waiting</span>
              <p className="text-3xl font-black text-teal-700">{analytics.queue.waiting}</p>
              <span className="text-[11px] text-amber-600 font-semibold">
                {analytics.queue.urgent} Urgent triage cases
              </span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
              <span className="text-xs font-bold text-slate-400 uppercase">In Consultation</span>
              <p className="text-3xl font-black text-emerald-700">{analytics.queue.inConsultation}</p>
              <span className="text-[11px] text-slate-400">Doctors actively seeing patients</span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
              <span className="text-xs font-bold text-slate-400 uppercase">Avg Wait Time</span>
              <p className="text-3xl font-black text-navy-900">~{analytics.performance.averageWaitMinutes}m</p>
              <span className="text-[11px] text-slate-400">Based on completed visits today</span>
            </div>
          </div>

          {/* Breakdown Grids */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
              <h3 className="font-bold text-base text-navy-900 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-teal-600" />
                <span>Appointment vs Walk-in Distribution</span>
              </h3>
              <div className="space-y-3 text-xs">
                <div>
                  <div className="flex justify-between mb-1 font-semibold">
                    <span>Scheduled Appointments</span>
                    <span>{analytics.distribution.appointment} visits</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-3">
                    <div
                      className="bg-teal-600 h-3 rounded-full"
                      style={{
                        width: `${
                          analytics.distribution.totalVisits > 0
                            ? (analytics.distribution.appointment / analytics.distribution.totalVisits) * 100
                            : 50
                        }%`,
                      }}
                    ></div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between mb-1 font-semibold">
                    <span>Unscheduled Walk-ins</span>
                    <span>{analytics.distribution.walkIn} visits</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-3">
                    <div
                      className="bg-navy-800 h-3 rounded-full"
                      style={{
                        width: `${
                          analytics.distribution.totalVisits > 0
                            ? (analytics.distribution.walkIn / analytics.distribution.totalVisits) * 100
                            : 50
                        }%`,
                      }}
                    ></div>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
              <h3 className="font-bold text-base text-navy-900 flex items-center gap-2">
                <Building className="w-5 h-5 text-teal-600" />
                <span>Hospital Resource Inventory</span>
              </h3>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-4 bg-slate-50 rounded-2xl">
                  <p className="text-xs text-slate-500 font-semibold uppercase">Active Doctors</p>
                  <p className="text-2xl font-black text-navy-900 mt-1">{analytics.resources.activeDoctors}</p>
                </div>
                <div className="p-4 bg-slate-50 rounded-2xl">
                  <p className="text-xs text-slate-500 font-semibold uppercase">Departments</p>
                  <p className="text-2xl font-black text-navy-900 mt-1">{analytics.resources.departments}</p>
                </div>
                <div className="p-4 bg-slate-50 rounded-2xl">
                  <p className="text-xs text-slate-500 font-semibold uppercase">Patients</p>
                  <p className="text-2xl font-black text-teal-700 mt-1">{analytics.resources.registeredPatients}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: USER & STAFF MANAGEMENT */}
      {activeTab === 'users' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden space-y-4">
          <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row gap-3 justify-between">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search user name or email..."
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <select
              value={userRoleFilter}
              onChange={(e) => setUserRoleFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold"
            >
              <option value="">All Roles</option>
              <option value="patient">Patient</option>
              <option value="doctor">Doctor</option>
              <option value="receptionist">Receptionist</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-6 py-3">User</th>
                  <th className="px-6 py-3">Email</th>
                  <th className="px-6 py-3">Role</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-50 transition">
                    <td className="px-6 py-4 font-bold text-slate-900">{u.name}</td>
                    <td className="px-6 py-4 text-slate-600">{u.email}</td>
                    <td className="px-6 py-4">
                      <span className="capitalize px-2 py-0.5 rounded font-bold text-[10px] bg-slate-100 text-slate-700">
                        {u.role}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                          u.accountStatus === 'active'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {u.accountStatus}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(u._id)}
                        className="text-xs font-semibold text-teal-700 hover:underline"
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

      {/* TAB 3: QUEUE POLICY EDITOR */}
      {activeTab === 'policy' && policy && (
        <form onSubmit={handleSavePolicy} className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm max-w-2xl space-y-4">
          <h3 className="font-bold text-base text-navy-900 border-b border-slate-100 pb-3">
            Clinic Queue Policy & Waiting Thresholds
          </h3>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
              Clinic Display Name
            </label>
            <input
              type="text"
              value={policy.clinicName || ''}
              onChange={(e) => setPolicy({ ...policy, clinicName: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Default Slot Duration (Minutes)
              </label>
              <input
                type="number"
                value={policy.defaultSlotDurationMinutes || 20}
                onChange={(e) => setPolicy({ ...policy, defaultSlotDurationMinutes: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Long Wait Flag Threshold (Minutes)
              </label>
              <input
                type="number"
                value={policy.longWaitThresholdMinutes || 45}
                onChange={(e) => setPolicy({ ...policy, longWaitThresholdMinutes: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
              Emergency Escalation Public Notice
            </label>
            <textarea
              rows={3}
              value={policy.emergencyInstructions || ''}
              onChange={(e) => setPolicy({ ...policy, emergencyInstructions: e.target.value })}
              className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
            ></textarea>
          </div>

          <button
            type="submit"
            className="px-6 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl shadow-xs"
          >
            Save Policy Configurations
          </button>
        </form>
      )}

      {/* TAB 4: AUDIT LOGS */}
      {activeTab === 'audit' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden space-y-4">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-bold text-base text-navy-900 flex items-center gap-2">
              <FileText className="w-5 h-5 text-teal-600" />
              <span>Immutable System Audit Trail</span>
            </h3>
            <span className="text-xs text-slate-500">{auditLogs.length} Records</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-6 py-3">Timestamp</th>
                  <th className="px-6 py-3">Action</th>
                  <th className="px-6 py-3">Actor</th>
                  <th className="px-6 py-3">Target</th>
                  <th className="px-6 py-3">Metadata</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditLogs.map((log) => (
                  <tr key={log._id} className="hover:bg-slate-50 transition">
                    <td className="px-6 py-4 font-mono text-[11px] text-slate-500">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 font-bold text-teal-800">
                      {log.action}
                    </td>
                    <td className="px-6 py-4">
                      <span className="font-semibold text-slate-800">{log.actorId?.name || 'System'}</span>{' '}
                      <span className="text-[10px] text-slate-400">({log.actorRole})</span>
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {log.targetType} ({log.targetId.slice(-6)})
                    </td>
                    <td className="px-6 py-4 text-[11px] text-slate-500 font-mono max-w-xs truncate">
                      {JSON.stringify(log.metadata || {})}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Staff Provisioning Modal */}
      {staffModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white max-w-lg w-full rounded-3xl p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-4">
            <h3 className="font-bold text-lg text-navy-900">
              Provision Staff Account
            </h3>

            <form onSubmit={handleCreateStaff} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={staffForm.name}
                  onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })}
                  placeholder="e.g. Dr. Amanda Smith"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={staffForm.email}
                  onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
                  placeholder="amanda@careflow.com"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Password *
                </label>
                <input
                  type="password"
                  required
                  value={staffForm.password}
                  onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })}
                  placeholder="Initial staff password"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Role *
                </label>
                <select
                  value={staffForm.role}
                  onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold"
                >
                  <option value="doctor">Doctor</option>
                  <option value="receptionist">Receptionist</option>
                  <option value="admin">Administrator</option>
                </select>
              </div>

              {staffForm.role === 'doctor' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                        Department
                      </label>
                      <select
                        value={staffForm.departmentId}
                        onChange={(e) => setStaffForm({ ...staffForm, departmentId: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs"
                      >
                        {departments.map((d) => (
                          <option key={d._id} value={d._id}>{d.name}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                        Specialization
                      </label>
                      <input
                        type="text"
                        required
                        value={staffForm.specialization}
                        onChange={(e) => setStaffForm({ ...staffForm, specialization: e.target.value })}
                        placeholder="e.g. Pediatric Cardiology"
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                        Room Number
                      </label>
                      <input
                        type="text"
                        value={staffForm.roomNumber}
                        onChange={(e) => setStaffForm({ ...staffForm, roomNumber: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                        Fee ($)
                      </label>
                      <input
                        type="number"
                        value={staffForm.consultationFee}
                        onChange={(e) => setStaffForm({ ...staffForm, consultationFee: Number(e.target.value) })}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs"
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="flex gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setStaffModalOpen(false)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl shadow-xs"
                >
                  Provision Account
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
