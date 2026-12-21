import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { getSocket } from '../../services/socket';
import toast from 'react-hot-toast';
import { Search, AlertCircle, X } from 'lucide-react';
import { StatusBadge } from '../../components/common/QueueBadge';

const ReceptionDashboard = () => {
  const [appointments, setAppointments] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [selectedDept, setSelectedDept] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [checkInLoading, setCheckInLoading] = useState(false);
  const [emergencyAlert, setEmergencyAlert] = useState(null);

  const fetchReceptionData = async () => {
    try {
      const today = new Date().toISOString().slice(0, 10);
      const [apptRes, deptRes] = await Promise.all([
        api.get(
          `/appointments/today?date=${today}${selectedDept ? `&departmentId=${selectedDept}` : ''}`
        ),
        api.get('/departments'),
      ]);

      if (apptRes.data.success) setAppointments(apptRes.data.appointments);
      if (deptRes.data.success) setDepartments(deptRes.data.departments);
    } catch (err) {
      console.error(err);
      toast.error('Could not load today’s appointments.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReceptionData();

    const socket = getSocket();
    socket.emit('join:reception');

    const handleUpdate = () => fetchReceptionData();
    const handleEmergency = (payload) => {
      setEmergencyAlert(payload);
      toast.error(`Emergency escalated: Token ${payload.tokenNumber}`);
    };

    socket.on('queue:updated', handleUpdate);
    socket.on('appointment:created', handleUpdate);
    socket.on('appointment:cancelled', handleUpdate);
    socket.on('emergency:alert', handleEmergency);

    return () => {
      socket.off('queue:updated', handleUpdate);
      socket.off('appointment:created', handleUpdate);
      socket.off('appointment:cancelled', handleUpdate);
      socket.off('emergency:alert', handleEmergency);
    };
  }, [selectedDept]);

  const handleCheckIn = async (appointmentId) => {
    setCheckInLoading(true);
    try {
      const res = await api.patch(`/appointments/${appointmentId}/check-in`);
      if (res.data.success) {
        toast.success(`Checked in. Token ${res.data.data.queueEntry.tokenNumber} issued.`);
        fetchReceptionData();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Check-in failed.');
    } finally {
      setCheckInLoading(false);
    }
  };

  const filtered = appointments.filter((a) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      (a.patientId?.name?.toLowerCase() || '').includes(q) ||
      (a.patientId?.email?.toLowerCase() || '').includes(q) ||
      (a.patientId?.phone?.toLowerCase() || '').includes(q) ||
      (a.bookingReference?.toLowerCase() || '').includes(q)
    );
  });

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-line pb-6">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-semibold text-ink tracking-[-0.02em]">
            Front desk
          </h1>
          <p className="text-sm text-ink-secondary">
            Check in scheduled arrivals, register walk-ins, and respond to emergency alerts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link to="/receptionist/walk-in" className="cf-btn-primary">
            Register walk-in
          </Link>
          <Link to="/public-queue" className="cf-btn-secondary">
            Lobby display
          </Link>
        </div>
      </div>

      {emergencyAlert && (
        <div
          className="bg-triage-emergencyBg border-2 border-triage-emergency rounded-panel p-4 flex items-start justify-between gap-4"
          role="alert"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-triage-emergency shrink-0 mt-0.5" />
            <div className="space-y-0.5 text-sm">
              <p className="font-semibold text-triage-emergency">
                Emergency priority assigned — Token {emergencyAlert.tokenNumber}
              </p>
              <p className="text-ink-secondary">{emergencyAlert.reason}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setEmergencyAlert(null)}
            className="p-1 text-ink-muted hover:text-ink rounded-control"
            aria-label="Dismiss emergency alert"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Search & filter bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            aria-label="Search appointments"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search name, phone, or booking reference"
            className="cf-input pl-9"
          />
        </div>

        <select
          aria-label="Filter by department"
          value={selectedDept}
          onChange={(e) => setSelectedDept(e.target.value)}
          className="cf-input w-full sm:w-56"
        >
          <option value="">All departments</option>
          {departments.map((d) => (
            <option key={d._id} value={d._id}>
              {d.name}
            </option>
          ))}
        </select>
      </div>

      {/* Appointments table */}
      <div className="cf-panel overflow-hidden">
        <div className="px-5 py-4 border-b border-line flex items-baseline justify-between gap-4">
          <h2 className="text-base font-semibold text-ink">Today’s appointments</h2>
          <span className="text-sm text-ink-muted num-tabular">
            {filtered.length} {filtered.length === 1 ? 'patient' : 'patients'}
          </span>
        </div>

        {loading ? (
          <p className="p-8 text-sm text-ink-muted">Loading appointments...</p>
        ) : filtered.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead className="bg-canvas text-ink-muted text-xs font-medium border-b border-line">
                <tr>
                  <th className="px-5 py-3">Reference</th>
                  <th className="px-5 py-3">Patient</th>
                  <th className="px-5 py-3">Contact</th>
                  <th className="px-5 py-3">Doctor and department</th>
                  <th className="px-5 py-3">Time</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((appt) => {
                  const canCheckIn = ['booked', 'confirmed'].includes(appt.status);
                  return (
                    <tr key={appt._id} className="hover:bg-canvas/50 transition-colors">
                      <td className="px-5 py-4 font-medium text-wayfinding-700 num-tabular whitespace-nowrap">
                        {appt.bookingReference}
                      </td>
                      <td className="px-5 py-4 font-medium text-ink">
                        {appt.patientId?.name || 'Walk-in patient'}
                      </td>
                      <td className="px-5 py-4 text-ink-secondary">
                        {appt.patientId?.phone || appt.patientId?.email || 'Not listed'}
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-medium text-ink">{appt.doctorId?.userId?.name}</p>
                        <p className="text-xs text-ink-muted">{appt.departmentId?.name}</p>
                      </td>
                      <td className="px-5 py-4 text-ink num-tabular whitespace-nowrap">
                        {appt.startTime} to {appt.endTime}
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <StatusBadge status={appt.status} />
                      </td>
                      <td className="px-5 py-4 text-right whitespace-nowrap">
                        {canCheckIn ? (
                          <button
                            type="button"
                            disabled={checkInLoading}
                            onClick={() => handleCheckIn(appt._id)}
                            className="cf-btn-primary py-1.5 px-3.5 text-xs"
                          >
                            Check in
                          </button>
                        ) : (
                          <span className="text-xs text-ink-muted">Checked in</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="p-10 text-center text-sm text-ink-muted">
            No appointments match your current search or department filter.
          </p>
        )}
      </div>
    </div>
  );
};

export default ReceptionDashboard;
