import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getSocket } from '../../services/socket';
import api from '../../services/api';
import {
  Calendar,
  Clock,
  Activity,
  PlusCircle,
  ArrowRight,
  UserCheck,
  CheckCircle2,
  AlertCircle,
  Flame,
} from 'lucide-react';
import { PriorityBadge, StatusBadge } from '../../components/common/QueueBadge';

const PatientDashboard = () => {
  const { user } = useAuth();
  const [activeQueue, setActiveQueue] = useState(null);
  const [upcomingAppointments, setUpcomingAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    try {
      const [queueRes, apptRes] = await Promise.all([
        api.get('/queue/my'),
        api.get('/appointments/my'),
      ]);

      if (queueRes.data.success && queueRes.data.hasActiveQueue) {
        setActiveQueue(queueRes.data.queue);
      } else {
        setActiveQueue(null);
      }

      if (apptRes.data.success) {
        const upcoming = apptRes.data.appointments.filter(
          (a) => ['booked', 'confirmed', 'checked_in'].includes(a.status)
        );
        setUpcomingAppointments(upcoming);
      }
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();

    const socket = getSocket();
    const handleUpdate = () => {
      fetchDashboardData();
    };

    socket.on('queue:updated', handleUpdate);
    socket.on('queue:called', handleUpdate);
    socket.on('queue:in_progress', handleUpdate);
    socket.on('queue:completed', handleUpdate);

    return () => {
      socket.off('queue:updated', handleUpdate);
      socket.off('queue:called', handleUpdate);
      socket.off('queue:in_progress', handleUpdate);
      socket.off('queue:completed', handleUpdate);
    };
  }, []);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12 flex justify-center">
        <div className="w-10 h-10 border-4 border-teal-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Welcome Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-teal-700 via-teal-800 to-navy-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl">
        <div className="space-y-1">
          <span className="text-xs font-bold text-teal-300 uppercase tracking-wider">
            Patient Portal
          </span>
          <h1 className="text-2xl sm:text-3xl font-black">
            Welcome, {user?.name}
          </h1>
          <p className="text-xs sm:text-sm text-teal-100 max-w-xl">
            Track your real-time queue position, schedule specialist visits, and review healthcare records.
          </p>
        </div>

        <Link
          to="/patient/book"
          className="inline-flex items-center gap-2 px-5 py-3 bg-white text-teal-800 hover:bg-teal-50 font-bold text-sm rounded-xl shadow-md transition shrink-0"
        >
          <PlusCircle className="w-4 h-4 text-teal-600" />
          <span>Book New Appointment</span>
        </Link>
      </div>

      {/* Active Queue Ticket (if patient has checked in today) */}
      {activeQueue ? (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-teal-500 shadow-xl space-y-6 relative overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <span className="w-3 h-3 rounded-full bg-emerald-500 animate-ping"></span>
              <h2 className="text-lg font-black text-navy-900">
                Your Active Queue Ticket for Today
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <PriorityBadge priority={activeQueue.priorityCategory} />
              <StatusBadge status={activeQueue.queueStatus} />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 items-center">
            {/* Token */}
            <div className="text-center p-4 bg-teal-50/70 border border-teal-200/80 rounded-2xl">
              <span className="text-xs font-bold text-teal-700 uppercase">Token Number</span>
              <p className="text-4xl sm:text-5xl font-black text-teal-900 font-mono mt-1">
                {activeQueue.tokenNumber}
              </p>
            </div>

            {/* Position */}
            <div className="text-center p-4 bg-slate-50 border border-slate-200 rounded-2xl">
              <span className="text-xs font-bold text-slate-500 uppercase">Your Position</span>
              <p className="text-3xl sm:text-4xl font-black text-navy-900 mt-1">
                {activeQueue.queuePosition === 0
                  ? 'Called!'
                  : activeQueue.queuePosition !== null
                  ? `#${activeQueue.queuePosition}`
                  : 'N/A'}
              </p>
            </div>

            {/* Estimated Wait */}
            <div className="text-center p-4 bg-slate-50 border border-slate-200 rounded-2xl">
              <span className="text-xs font-bold text-slate-500 uppercase">Est. Wait Time</span>
              <p className="text-2xl sm:text-3xl font-black text-teal-700 mt-1">
                {activeQueue.estimatedWaitFormatted}
              </p>
              <span className="text-[10px] text-slate-400">Dynamic Live Estimate</span>
            </div>

            {/* Assigned Room & Doctor */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-1">
              <span className="text-xs font-bold text-slate-500 uppercase">Doctor & Suite</span>
              <p className="text-sm font-bold text-navy-900 truncate">
                {activeQueue.doctorId?.userId?.name || 'Assigned Physician'}
              </p>
              <p className="text-xs font-semibold text-teal-700">
                {activeQueue.doctorId?.roomNumber || 'Room 101'}
              </p>
              <Link
                to="/patient/queue"
                className="text-xs font-bold text-teal-600 hover:text-teal-700 inline-flex items-center gap-1 pt-1"
              >
                <span>Open Live Tracker</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-slate-100 rounded-2xl text-slate-500">
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-base text-navy-900">
                No Active Queue Ticket Right Now
              </h3>
              <p className="text-xs text-slate-500">
                Have an appointment today? Check in below to receive your live token number.
              </p>
            </div>
          </div>
          <Link
            to="/patient/appointments"
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition shrink-0"
          >
            View Appointments
          </Link>
        </div>
      )}

      {/* Upcoming Appointments List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-navy-900 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-teal-600" />
            <span>Upcoming Appointments</span>
          </h2>
          <Link
            to="/patient/appointments"
            className="text-xs font-bold text-teal-600 hover:underline"
          >
            View All ({upcomingAppointments.length})
          </Link>
        </div>

        {upcomingAppointments.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {upcomingAppointments.map((appt) => (
              <div
                key={appt._id}
                className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs hover:border-teal-400 transition space-y-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500 font-mono">
                    {appt.bookingReference}
                  </span>
                  <StatusBadge status={appt.status} />
                </div>

                <div className="space-y-1">
                  <h3 className="font-bold text-base text-navy-900">
                    {appt.doctorId?.userId?.name || 'Dr. Specialist'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {appt.departmentId?.name} ({appt.doctorId?.specialization})
                  </p>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600 font-medium">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-teal-600" />
                    <span>{appt.appointmentDate}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-teal-600" />
                    <span>{appt.startTime}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center space-y-3">
            <p className="text-sm text-slate-500">You have no upcoming scheduled appointments.</p>
            <Link
              to="/patient/book"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl transition"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Book Appointment Now</span>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default PatientDashboard;
