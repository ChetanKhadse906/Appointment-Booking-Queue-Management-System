import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import toast from 'react-hot-toast';
import {
  Calendar,
  Clock,
  UserCheck,
  XCircle,
  Activity,
  ArrowRight,
  PlusCircle,
  FileText,
  AlertCircle,
} from 'lucide-react';
import { StatusBadge } from '../../components/common/QueueBadge';

const MyAppointmentsPage = () => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [cancellingId, setCancellingId] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const fetchAppointments = async () => {
    try {
      const res = await api.get('/appointments/my');
      if (res.data.success) {
        setAppointments(res.data.appointments);
      }
    } catch (err) {
      toast.error('Failed to load appointments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointments();
  }, []);

  // Self check-in action
  const handleCheckIn = async (appointmentId) => {
    setActionLoading(true);
    try {
      const res = await api.patch(`/appointments/${appointmentId}/check-in`);
      if (res.data.success) {
        toast.success(`Checked in! Queue token issued: ${res.data.data.queueEntry.tokenNumber}`);
        fetchAppointments();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Check-in failed');
    } finally {
      setActionLoading(false);
    }
  };

  // Cancel appointment action
  const handleCancel = async (e) => {
    e.preventDefault();
    if (!cancellingId) return;

    setActionLoading(true);
    try {
      const res = await api.patch(`/appointments/${cancellingId}/cancel`, {
        reason: cancelReason || 'Cancelled by patient',
      });
      if (res.data.success) {
        toast.success('Appointment cancelled');
        setCancellingId(null);
        setCancelReason('');
        fetchAppointments();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cancellation failed');
    } finally {
      setActionLoading(false);
    }
  };

  const filtered = appointments.filter((a) => {
    if (filter === 'all') return true;
    if (filter === 'active') return ['booked', 'confirmed', 'checked_in'].includes(a.status);
    if (filter === 'completed') return a.status === 'completed';
    if (filter === 'cancelled') return a.status === 'cancelled';
    return true;
  });

  const todayStr = new Date().toISOString().slice(0, 10);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-navy-900">
            My Appointments
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            View booking references, perform arrival check-in, or manage your scheduled visits.
          </p>
        </div>

        <Link
          to="/patient/book"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl shadow-md shadow-teal-600/30 transition shrink-0"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Book Appointment</span>
        </Link>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 border-b border-slate-200 pb-2 text-xs font-bold">
        {[
          { key: 'all', label: 'All Bookings' },
          { key: 'active', label: 'Active & Upcoming' },
          { key: 'completed', label: 'Completed' },
          { key: 'cancelled', label: 'Cancelled' },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={`px-3 py-1.5 rounded-lg transition ${
              filter === tab.key
                ? 'bg-teal-50 text-teal-800 border border-teal-200'
                : 'text-slate-500 hover:text-navy-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* List */}
      {loading ? (
        <div className="py-12 flex justify-center">
          <div className="w-8 h-8 border-3 border-teal-600 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : filtered.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((appt) => {
            const isToday = appt.appointmentDate === todayStr;
            const canCheckIn = ['booked', 'confirmed'].includes(appt.status);
            const canCancel = ['booked', 'confirmed'].includes(appt.status);

            return (
              <div
                key={appt._id}
                className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs hover:border-teal-400 transition space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-teal-800 bg-teal-50 px-2 py-0.5 rounded border border-teal-100">
                      {appt.bookingReference}
                    </span>
                    <StatusBadge status={appt.status} />
                  </div>

                  <div>
                    <h3 className="font-bold text-base text-navy-900">
                      {appt.doctorId?.userId?.name || 'Dr. Specialist'}
                    </h3>
                    <p className="text-xs text-slate-500 font-medium">
                      {appt.departmentId?.name} ({appt.doctorId?.specialization})
                    </p>
                    <p className="text-[11px] text-teal-700 font-semibold mt-0.5">
                      {appt.doctorId?.roomNumber || 'Room 101'}
                    </p>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-2xl flex items-center justify-between text-xs font-semibold text-slate-700">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-teal-600" />
                      <span>{appt.appointmentDate}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-teal-600" />
                      <span>{appt.startTime} - {appt.endTime}</span>
                    </div>
                  </div>

                  {appt.notes && (
                    <p className="text-xs text-slate-500 bg-slate-50/50 p-2.5 rounded-xl border border-slate-100 italic">
                      "{appt.notes}"
                    </p>
                  )}
                </div>

                {/* Actions */}
                <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                  {appt.status === 'checked_in' ? (
                    <Link
                      to="/patient/queue"
                      className="w-full py-2 bg-teal-50 hover:bg-teal-100 text-teal-800 text-xs font-bold rounded-xl transition text-center flex items-center justify-center gap-1.5 border border-teal-200"
                    >
                      <Activity className="w-3.5 h-3.5 text-teal-600" />
                      <span>View Live Queue Token</span>
                    </Link>
                  ) : (
                    <>
                      {canCheckIn && (
                        <button
                          type="button"
                          disabled={actionLoading}
                          onClick={() => handleCheckIn(appt._id)}
                          className="flex-1 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl transition flex items-center justify-center gap-1 shadow-xs"
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>Check In Now</span>
                        </button>
                      )}

                      {canCancel && (
                        <button
                          type="button"
                          onClick={() => setCancellingId(appt._id)}
                          className="px-3 py-2 bg-slate-100 hover:bg-red-50 hover:text-red-700 text-slate-600 text-xs font-bold rounded-xl transition"
                        >
                          Cancel
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 space-y-3">
          <p className="text-sm text-slate-500">No appointments found under this filter.</p>
          <Link
            to="/patient/book"
            className="inline-flex items-center gap-1 px-4 py-2 bg-teal-600 text-white text-xs font-bold rounded-xl"
          >
            <span>Book an Appointment</span>
          </Link>
        </div>
      )}

      {/* Cancellation Dialog Modal */}
      {cancellingId && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white max-w-md w-full rounded-3xl p-6 shadow-2xl border border-slate-200 space-y-4">
            <h3 className="font-bold text-base text-navy-900 flex items-center gap-2">
              <XCircle className="w-5 h-5 text-red-500" />
              <span>Confirm Appointment Cancellation</span>
            </h3>
            <p className="text-xs text-slate-600">
              Are you sure you wish to cancel this appointment? This action will free up the slot for other patients.
            </p>

            <textarea
              rows={2}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Reason for cancellation (optional)..."
              className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-red-500"
            ></textarea>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCancellingId(null)}
                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl"
              >
                Keep Booking
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={handleCancel}
                className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl"
              >
                {actionLoading ? 'Cancelling...' : 'Confirm Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyAppointmentsPage;
