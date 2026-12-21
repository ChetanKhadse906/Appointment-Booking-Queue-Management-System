import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getSocket } from '../../services/socket';
import api from '../../services/api';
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
        const upcoming = apptRes.data.appointments.filter((a) =>
          ['booked', 'confirmed', 'checked_in'].includes(a.status)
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
    const handleUpdate = () => fetchDashboardData();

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
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 text-sm text-ink-muted">
        Loading your overview...
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-line pb-6">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-semibold text-ink tracking-[-0.02em]">
            Welcome, {user?.name}
          </h1>
          <p className="text-sm text-ink-secondary">
            Check today’s queue ticket or manage your upcoming visits.
          </p>
        </div>
        <Link to="/patient/book" className="cf-btn-primary shrink-0">
          Book a visit
        </Link>
      </div>

      {/* Active Queue Ticket */}
      {activeQueue ? (
        <section className="bg-surface border border-wayfinding-200 border-l-4 border-l-wayfinding-600 rounded-ticket p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-ink">
              Today’s queue ticket
            </h2>
            <div className="flex items-center gap-2">
              <PriorityBadge priority={activeQueue.priorityCategory} />
              <StatusBadge status={activeQueue.queueStatus} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-start">
            <div>
              <p className="text-xs text-ink-muted">Token</p>
              <p className="text-4xl font-semibold text-ink num-tabular tracking-[-0.02em] mt-1">
                {activeQueue.tokenNumber}
              </p>
            </div>

            <div>
              <p className="text-xs text-ink-muted">Position in line</p>
              <p className="text-2xl font-semibold text-ink num-tabular mt-1">
                {activeQueue.queuePosition === 0
                  ? 'Your turn'
                  : activeQueue.queuePosition !== null
                  ? `#${activeQueue.queuePosition}`
                  : 'Pending'}
              </p>
            </div>

            <div>
              <p className="text-xs text-ink-muted">Estimated wait</p>
              <p className="text-2xl font-semibold text-wayfinding-700 num-tabular mt-1">
                {activeQueue.estimatedWaitFormatted}
              </p>
            </div>

            <div className="space-y-1">
              <p className="text-xs text-ink-muted">Doctor and room</p>
              <p className="text-sm font-semibold text-ink">
                {activeQueue.doctorId?.userId?.name || 'Assigned doctor'}
              </p>
              <p className="text-sm text-ink-secondary">
                {activeQueue.doctorId?.roomNumber || 'Room unassigned'}
              </p>
              <Link
                to="/patient/queue"
                className="inline-block text-sm font-medium text-wayfinding-600 hover:underline pt-1"
              >
                Open live tracker
              </Link>
            </div>
          </div>
        </section>
      ) : (
        <section className="cf-panel p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-ink">
              No active queue ticket today
            </h2>
            <p className="text-sm text-ink-secondary">
              If you have an appointment scheduled for today, check in from your appointments list to get a token.
            </p>
          </div>
          <Link to="/patient/appointments" className="cf-btn-secondary shrink-0">
            View appointments
          </Link>
        </section>
      )}

      {/* Upcoming Appointments */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-lg font-semibold text-ink">
            Upcoming appointments
          </h2>
          <Link
            to="/patient/appointments"
            className="text-sm font-medium text-wayfinding-600 hover:underline"
          >
            View all ({upcomingAppointments.length})
          </Link>
        </div>

        {upcomingAppointments.length > 0 ? (
          <div className="cf-panel overflow-hidden divide-y divide-line">
            {upcomingAppointments.map((appt) => (
              <div
                key={appt._id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-canvas/50 transition-colors"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="text-base font-semibold text-ink">
                      {appt.doctorId?.userId?.name || 'Clinic doctor'}
                    </h3>
                    <StatusBadge status={appt.status} />
                  </div>
                  <p className="text-sm text-ink-secondary">
                    {appt.departmentId?.name}, {appt.doctorId?.specialization}
                  </p>
                </div>

                <div className="flex flex-wrap sm:flex-col sm:items-end gap-x-4 gap-y-0.5 text-sm">
                  <p className="font-medium text-ink num-tabular">
                    {appt.appointmentDate}, {appt.startTime}
                  </p>
                  <p className="text-xs text-ink-muted num-tabular">
                    Ref {appt.bookingReference}
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="cf-panel p-8 text-center space-y-3">
            <p className="text-sm text-ink-secondary">
              You have no upcoming appointments scheduled.
            </p>
            <Link to="/patient/book" className="cf-btn-primary">
              Book a visit
            </Link>
          </div>
        )}
      </section>
    </div>
  );
};

export default PatientDashboard;
