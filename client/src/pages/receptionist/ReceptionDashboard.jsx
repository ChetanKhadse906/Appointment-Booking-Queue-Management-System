import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { getSocket } from '../../services/socket';
import toast from 'react-hot-toast';
import {
  Users,
  UserCheck,
  UserPlus,
  Clock,
  Search,
  Calendar,
  Building,
  CheckCircle2,
  Stethoscope,
  Activity,
  ArrowRight,
  Filter,
} from 'lucide-react';
import { PriorityBadge, StatusBadge } from '../../components/common/QueueBadge';

const ReceptionDashboard = () => {
  const [appointments, setAppointments] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [selectedDept, setSelectedDept] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [checkInLoading, setCheckInLoading] = useState(false);

  const fetchReceptionData = async () => {
    try {
      const today = new Date().toISOString().slice(0, 10);
      const [apptRes, deptRes] = await Promise.all([
        api.get(`/appointments/today?date=${today}${selectedDept ? `&departmentId=${selectedDept}` : ''}`),
        api.get('/departments'),
      ]);

      if (apptRes.data.success) {
        setAppointments(apptRes.data.appointments);
      }
      if (deptRes.data.success) {
        setDepartments(deptRes.data.departments);
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to load reception appointments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReceptionData();

    const socket = getSocket();
    socket.emit('join:reception');

    const handleUpdate = () => {
      fetchReceptionData();
    };

    socket.on('queue:updated', handleUpdate);
    socket.on('appointment:created', handleUpdate);
    socket.on('appointment:cancelled', handleUpdate);

    return () => {
      socket.off('queue:updated', handleUpdate);
      socket.off('appointment:created', handleUpdate);
      socket.off('appointment:cancelled', handleUpdate);
    };
  }, [selectedDept]);

  const handleCheckIn = async (appointmentId) => {
    setCheckInLoading(true);
    try {
      const res = await api.patch(`/appointments/${appointmentId}/check-in`);
      if (res.data.success) {
        toast.success(`Check-in successful! Token: ${res.data.data.queueEntry.tokenNumber}`);
        fetchReceptionData();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Check-in failed');
    } finally {
      setCheckInLoading(false);
    }
  };

  const filtered = appointments.filter((a) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    const patientName = a.patientId?.name?.toLowerCase() || '';
    const patientEmail = a.patientId?.email?.toLowerCase() || '';
    const patientPhone = a.patientId?.phone?.toLowerCase() || '';
    const ref = a.bookingReference?.toLowerCase() || '';
    return patientName.includes(q) || patientEmail.includes(q) || patientPhone.includes(q) || ref.includes(q);
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm">
        <div>
          <span className="text-xs font-bold text-teal-600 uppercase tracking-wider">
            Front Desk Management
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-navy-900">
            Reception Hub
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Check-in arrived appointments, register walk-in patients, and monitor live queues.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/receptionist/walk-in"
            className="inline-flex items-center gap-2 px-5 py-3 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs sm:text-sm rounded-xl shadow-md shadow-teal-600/30 transition shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            <span>Register Walk-in Patient</span>
          </Link>
          <Link
            to="/public-queue"
            className="inline-flex items-center gap-2 px-4 py-3 bg-navy-800 hover:bg-navy-900 text-white font-bold text-xs sm:text-sm rounded-xl transition shrink-0"
          >
            <span>Waiting TV Board</span>
          </Link>
        </div>
      </div>

      {/* Quick Search & Department Filters */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by patient name, phone, or CF- reference..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white transition"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d._id} value={d._id}>
                {d.name} ({d.code})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Today's Appointments Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden space-y-4">
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-bold text-base text-navy-900 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-teal-600" />
            <span>Today's Scheduled Consultations</span>
            <span className="text-xs bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full font-bold">
              {filtered.length} Patients
            </span>
          </h2>
        </div>

        {loading ? (
          <div className="py-12 flex justify-center">
            <div className="w-8 h-8 border-3 border-teal-600 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : filtered.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-6 py-3">Booking Ref</th>
                  <th className="px-6 py-3">Patient Name</th>
                  <th className="px-6 py-3">Contact</th>
                  <th className="px-6 py-3">Department & Doctor</th>
                  <th className="px-6 py-3">Scheduled Time</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((appt) => {
                  const canCheckIn = ['booked', 'confirmed'].includes(appt.status);

                  return (
                    <tr key={appt._id} className="hover:bg-slate-50 transition">
                      <td className="px-6 py-4 font-mono font-bold text-teal-700">
                        {appt.bookingReference}
                      </td>
                      <td className="px-6 py-4 font-bold text-slate-900">
                        {appt.patientId?.name || 'Walk-in Registered'}
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        {appt.patientId?.phone || appt.patientId?.email || 'N/A'}
                      </td>
                      <td className="px-6 py-4">
                        <p className="font-semibold text-slate-800">
                          {appt.doctorId?.userId?.name}
                        </p>
                        <p className="text-[11px] text-slate-400">{appt.departmentId?.name}</p>
                      </td>
                      <td className="px-6 py-4 font-bold text-slate-700">
                        {appt.startTime} - {appt.endTime}
                      </td>
                      <td className="px-6 py-4">
                        <StatusBadge status={appt.status} />
                      </td>
                      <td className="px-6 py-4 text-right">
                        {canCheckIn ? (
                          <button
                            type="button"
                            disabled={checkInLoading}
                            onClick={() => handleCheckIn(appt._id)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-lg shadow-xs transition"
                          >
                            <UserCheck className="w-3.5 h-3.5" />
                            <span>Check In</span>
                          </button>
                        ) : (
                          <span className="text-slate-400 font-medium">Checked In</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-12 text-center text-slate-400 text-xs">
            No scheduled appointments found for today matching your search filters.
          </div>
        )}
      </div>
    </div>
  );
};

export default ReceptionDashboard;
