import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import toast from 'react-hot-toast';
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
    } catch {
      toast.error('Could not load your appointments.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointments();
  }, []);

  const handleCheckIn = async (appointmentId) => {
    setActionLoading(true);
    try {
      const res = await api.patch(`/appointments/${appointmentId}/check-in`);
      if (res.data.success) {
        toast.success(`Checked in. Your token is ${res.data.data.queueEntry.tokenNumber}.`);
        fetchAppointments();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Check-in failed. Ask at the front desk for help.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancel = async (e) => {
    e.preventDefault();
    if (!cancellingId) return;

    setActionLoading(true);
    try {
      const res = await api.patch(`/appointments/${cancellingId}/cancel`, {
        reason: cancelReason || 'Cancelled by patient',
      });
      if (res.data.success) {
        toast.success('Appointment cancelled.');
        setCancellingId(null);
        setCancelReason('');
        fetchAppointments();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not cancel this appointment.');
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

  const tabs = [
    { key: 'all', label: 'All' },
    { key: 'active', label: 'Upcoming' },
    { key: 'completed', label: 'Completed' },
    { key: 'cancelled', label: 'Cancelled' },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-semibold text-ink tracking-[-0.02em]">
            My appointments
          </h1>
          <p className="text-sm text-ink-secondary">
            Check in when you arrive at the clinic, open your live token, or cancel a visit.
          </p>
        </div>
        <Link to="/patient/book" className="cf-btn-primary shrink-0">
          Book a visit
        </Link>
      </div>

      {/* Underline tabs */}
      <div className="flex gap-6 border-b border-line" role="tablist">
        {tabs.map((tab) => {
          const active = filter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(tab.key)}
              className={`pb-3 text-sm font-medium border-b-2 -mb-px transition-colors ${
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

      {loading ? (
        <p className="py-10 text-sm text-ink-muted">Loading appointments...</p>
      ) : filtered.length > 0 ? (
        <div className="cf-panel overflow-hidden divide-y divide-line">
          {filtered.map((appt) => {
            const canCheckIn = ['booked', 'confirmed'].includes(appt.status);
            const canCancel = ['booked', 'confirmed'].includes(appt.status);

            return (
              <div
                key={appt._id}
                className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-base font-semibold text-ink">
                      {appt.doctorId?.userId?.name || 'Clinic doctor'}
                    </h2>
                    <StatusBadge status={appt.status} />
                  </div>
                  <p className="text-sm text-ink-secondary">
                    {appt.departmentId?.name}, {appt.doctorId?.roomNumber || 'Room unassigned'}
                  </p>
                  <p className="text-sm text-ink-muted num-tabular">
                    {appt.appointmentDate}, {appt.startTime} to {appt.endTime} — Reference {appt.bookingReference}
                  </p>
                  {appt.notes && (
                    <p className="text-sm text-ink-secondary pt-1 max-w-[60ch]">
                      Note: {appt.notes}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {appt.status === 'checked_in' ? (
                    <Link to="/patient/queue" className="cf-btn-secondary">
                      Open live queue
                    </Link>
                  ) : (
                    <>
                      {canCheckIn && (
                        <button
                          type="button"
                          disabled={actionLoading}
                          onClick={() => handleCheckIn(appt._id)}
                          className="cf-btn-primary"
                        >
                          Check in
                        </button>
                      )}
                      {canCancel && (
                        <button
                          type="button"
                          onClick={() => setCancellingId(appt._id)}
                          className="cf-btn-quiet text-triage-emergency hover:bg-triage-emergencyBg"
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
        <div className="cf-panel p-10 text-center space-y-3">
          <p className="text-sm text-ink-secondary">
            No appointments match this filter.
          </p>
          <Link to="/patient/book" className="cf-btn-primary">
            Book a visit
          </Link>
        </div>
      )}

      {/* Cancel confirmation dialog */}
      {cancellingId && (
        <div
          className="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-dialog-title"
        >
          <form
            onSubmit={handleCancel}
            className="bg-surface border border-line max-w-md w-full rounded-panel p-6 space-y-4 shadow-xl"
          >
            <div className="space-y-1">
              <h3 id="cancel-dialog-title" className="text-lg font-semibold text-ink">
                Cancel this appointment?
              </h3>
              <p className="text-sm text-ink-secondary">
                This time slot will open up for other patients right away.
              </p>
            </div>

            <div>
              <label htmlFor="cancel-reason" className="cf-label">
                Reason (optional)
              </label>
              <textarea
                id="cancel-reason"
                rows={2}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Share a quick note if helpful"
                className="cf-input"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCancellingId(null)}
                className="cf-btn-secondary"
              >
                Keep appointment
              </button>
              <button
                type="submit"
                disabled={actionLoading}
                className="inline-flex items-center justify-center px-4 py-2.5 bg-triage-emergency hover:bg-red-800 disabled:opacity-50 text-white text-sm font-medium rounded-control transition-colors"
              >
                {actionLoading ? 'Cancelling...' : 'Cancel appointment'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default MyAppointmentsPage;
