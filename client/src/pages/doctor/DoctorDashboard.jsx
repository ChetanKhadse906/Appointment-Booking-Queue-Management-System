import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getSocket } from '../../services/socket';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { PriorityBadge } from '../../components/common/QueueBadge';

const DoctorDashboard = () => {
  const { user } = useAuth();
  const [queueData, setQueueData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const [priorityModalEntry, setPriorityModalEntry] = useState(null);
  const [newPriority, setNewPriority] = useState('urgent');
  const [priorityReason, setPriorityReason] = useState('');

  const fetchDoctorQueue = async () => {
    if (!user) return;
    try {
      let docId = user.doctorId || user.doctorProfile?._id;
      if (!docId) {
        const meRes = await api.get('/auth/me');
        if (meRes.data.user?.doctorProfile?._id) {
          docId = meRes.data.user.doctorProfile._id;
        }
      }

      if (docId) {
        const res = await api.get(`/queue/doctor/${docId}`);
        if (res.data.success) setQueueData(res.data);
      }
    } catch (err) {
      console.error(err);
      toast.error('Could not load your consultation queue.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDoctorQueue();

    const socket = getSocket();
    const docId = user?.doctorId || user?.doctorProfile?._id;
    if (docId) socket.emit('join:doctor', docId);

    const handleUpdate = () => fetchDoctorQueue();
    socket.on('queue:updated', handleUpdate);

    return () => {
      if (docId) socket.emit('leave:doctor', docId);
      socket.off('queue:updated', handleUpdate);
    };
  }, [user]);

  const handleCallPatient = async (entryId) => {
    setActionLoading(true);
    try {
      const res = await api.patch(`/queue/${entryId}/call`);
      if (res.data.success) {
        toast.success(`Called token ${res.data.entry.tokenNumber}.`);
        fetchDoctorQueue();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not call patient.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleStartConsultation = async (entryId) => {
    setActionLoading(true);
    try {
      const res = await api.patch(`/queue/${entryId}/start`);
      if (res.data.success) {
        toast.success(`Consultation started for ${res.data.entry.tokenNumber}.`);
        fetchDoctorQueue();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not start consultation.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCompleteConsultation = async (entryId) => {
    setActionLoading(true);
    try {
      const res = await api.patch(`/queue/${entryId}/complete`);
      if (res.data.success) {
        toast.success(`Consultation completed for ${res.data.entry.tokenNumber}.`);
        fetchDoctorQueue();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not complete consultation.');
    } finally {
      setActionLoading(false);
    }
  };

  const openPriorityModal = (entry) => {
    setPriorityModalEntry(entry);
    setNewPriority(entry.priorityCategory === 'standard' ? 'urgent' : entry.priorityCategory);
    setPriorityReason(entry.priorityReason || '');
  };

  const handleSavePriority = async (e) => {
    e.preventDefault();
    if (!priorityModalEntry) return;

    if (['emergency', 'urgent'].includes(newPriority) && priorityReason.trim().length < 5) {
      toast.error('Enter a clinical reason (at least 5 characters) for urgent or emergency priority.');
      return;
    }

    setActionLoading(true);
    try {
      const res = await api.patch(`/queue/${priorityModalEntry._id}/priority`, {
        priorityCategory: newPriority,
        priorityReason,
      });

      if (res.data.success) {
        toast.success(`Priority updated to ${newPriority}.`);
        setPriorityModalEntry(null);
        setPriorityReason('');
        fetchDoctorQueue();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update priority.');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 text-sm text-ink-muted">
        Loading consultation queue...
      </div>
    );
  }

  const inProgress = queueData?.inProgress;
  const currentlyCalled = queueData?.currentlyCalled;
  const waitingList = queueData?.waitingQueue || [];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-line pb-6">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-semibold text-ink tracking-[-0.02em]">
            {user?.name}
          </h1>
          <p className="text-sm text-ink-secondary">
            {queueData?.doctor?.specialization || 'Clinic physician'},{' '}
            <span className="font-medium text-ink">
              {queueData?.doctor?.roomNumber || 'Room 101'}
            </span>
          </p>
        </div>

        <dl className="flex items-center gap-8 text-sm">
          <div>
            <dt className="text-xs text-ink-muted">Waiting</dt>
            <dd className="text-2xl font-semibold text-ink num-tabular">{waitingList.length}</dd>
          </div>
          <div>
            <dt className="text-xs text-ink-muted">Completed</dt>
            <dd className="text-2xl font-semibold text-clear num-tabular">
              {queueData?.completedCount || 0}
            </dd>
          </div>
        </dl>
      </div>

      {/* Active consultation and currently called */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* In consultation */}
        <section
          className={`bg-surface rounded-panel p-6 sm:p-7 space-y-5 border ${
            inProgress
              ? 'border-clear-border border-l-4 border-l-clear'
              : 'border-line'
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-ink">In consultation</h2>
            {inProgress && <PriorityBadge priority={inProgress.priorityCategory} />}
          </div>

          {inProgress ? (
            <div className="space-y-5">
              <div className="flex items-baseline justify-between gap-4">
                <div>
                  <p className="text-xs text-ink-muted">Token</p>
                  <p className="text-4xl font-semibold text-ink num-tabular tracking-[-0.02em]">
                    {inProgress.tokenNumber}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-base font-semibold text-ink">
                    {inProgress.patientId?.name || 'Walk-in patient'}
                  </p>
                  <p className="text-xs text-ink-muted">
                    {inProgress.patientId?.phone || inProgress.patientId?.email}
                  </p>
                </div>
              </div>

              {inProgress.priorityReason && (
                <div className="p-3.5 bg-triage-urgentBg border border-triage-urgentBorder rounded-control text-sm text-ink">
                  <span className="font-medium text-triage-urgent">Clinical note: </span>
                  {inProgress.priorityReason}
                </div>
              )}

              <button
                type="button"
                disabled={actionLoading}
                onClick={() => handleCompleteConsultation(inProgress._id)}
                className="inline-flex items-center justify-center w-full py-2.5 px-4 bg-clear hover:bg-[#17513D] disabled:opacity-50 text-white text-sm font-medium rounded-control transition-colors"
              >
                Complete consultation
              </button>
            </div>
          ) : (
            <p className="py-6 text-sm text-ink-muted">
              No consultation is active right now. Start a called patient or call the next person in line.
            </p>
          )}
        </section>

        {/* Called to room */}
        <section
          className={`bg-surface rounded-panel p-6 sm:p-7 space-y-5 border ${
            currentlyCalled
              ? 'border-triage-urgentBorder border-l-4 border-l-triage-urgent'
              : 'border-line'
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-ink">Called to room</h2>
            {currentlyCalled && <PriorityBadge priority={currentlyCalled.priorityCategory} />}
          </div>

          {currentlyCalled ? (
            <div className="space-y-5">
              <div className="flex items-baseline justify-between gap-4">
                <div>
                  <p className="text-xs text-ink-muted">Token</p>
                  <p className="text-4xl font-semibold text-triage-urgent num-tabular tracking-[-0.02em]">
                    {currentlyCalled.tokenNumber}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-base font-semibold text-ink">
                    {currentlyCalled.patientId?.name || 'Walk-in patient'}
                  </p>
                  <p className="text-xs text-ink-muted">
                    {currentlyCalled.patientId?.phone || currentlyCalled.patientId?.email}
                  </p>
                </div>
              </div>

              <div className="flex gap-2.5">
                <button
                  type="button"
                  disabled={actionLoading || Boolean(inProgress)}
                  onClick={() => handleStartConsultation(currentlyCalled._id)}
                  className="cf-btn-primary flex-1"
                >
                  Start consultation
                </button>
                <button
                  type="button"
                  onClick={() => openPriorityModal(currentlyCalled)}
                  className="cf-btn-secondary"
                >
                  Set priority
                </button>
              </div>
            </div>
          ) : (
            <p className="py-6 text-sm text-ink-muted">
              No patient has been called yet. Use “Call patient” from the waiting list below.
            </p>
          )}
        </section>
      </div>

      {/* Waiting queue table */}
      <section className="cf-panel overflow-hidden">
        <div className="px-5 py-4 border-b border-line flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-ink">Waiting queue</h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Ordered with emergency first, then urgent, then arrival order.
            </p>
          </div>
          <span className="text-sm text-ink-muted num-tabular">
            {waitingList.length} waiting
          </span>
        </div>

        {waitingList.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead className="bg-canvas text-ink-muted text-xs font-medium border-b border-line">
                <tr>
                  <th className="px-5 py-3">Pos.</th>
                  <th className="px-5 py-3">Token</th>
                  <th className="px-5 py-3">Patient</th>
                  <th className="px-5 py-3">Visit</th>
                  <th className="px-5 py-3">Priority</th>
                  <th className="px-5 py-3">Est. wait</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {waitingList.map((entry) => {
                  const rowAccent =
                    entry.priorityCategory === 'emergency'
                      ? 'bg-triage-emergencyBg/50 shadow-[inset_4px_0_0_#A61B1B]'
                      : entry.priorityCategory === 'urgent'
                      ? 'bg-triage-urgentBg/40 shadow-[inset_4px_0_0_#9A4A06]'
                      : 'hover:bg-canvas/50';

                  return (
                    <tr key={entry._id} className={`transition-colors ${rowAccent}`}>
                      <td className="px-5 py-4 font-medium text-ink-muted num-tabular">
                        {entry.queuePosition}
                      </td>
                      <td className="px-5 py-4 font-semibold text-ink num-tabular whitespace-nowrap">
                        {entry.tokenNumber}
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-medium text-ink">
                          {entry.patientId?.name || 'Walk-in patient'}
                        </p>
                        {entry.priorityReason ? (
                          <p className="text-xs text-ink-secondary mt-0.5 max-w-[32ch]">
                            {entry.priorityReason}
                          </p>
                        ) : (
                          <p className="text-xs text-ink-muted">
                            {entry.patientId?.phone || entry.patientId?.email}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-4 text-ink-secondary capitalize">
                        {entry.visitId?.visitType === 'appointment' ? 'Appointment' : 'Walk-in'}
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <PriorityBadge priority={entry.priorityCategory} />
                      </td>
                      <td className="px-5 py-4 font-medium text-wayfinding-700 num-tabular whitespace-nowrap">
                        {entry.estimatedWaitFormatted}
                      </td>
                      <td className="px-5 py-4 text-right whitespace-nowrap space-x-2">
                        <button
                          type="button"
                          onClick={() => openPriorityModal(entry)}
                          className="cf-btn-secondary py-1.5 px-3 text-xs"
                        >
                          Set priority
                        </button>
                        <button
                          type="button"
                          disabled={actionLoading || Boolean(currentlyCalled)}
                          onClick={() => handleCallPatient(entry._id)}
                          className="cf-btn-primary py-1.5 px-3.5 text-xs"
                        >
                          Call patient
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="p-10 text-center text-sm text-ink-muted">
            No patients are waiting in your queue right now.
          </p>
        )}
      </section>

      {/* Priority Override Modal */}
      {priorityModalEntry && (
        <div
          className="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="priority-dialog-title"
        >
          <div className="bg-surface border border-line max-w-lg w-full rounded-panel p-6 sm:p-7 space-y-5 shadow-xl">
            <div className="space-y-1">
              <h3 id="priority-dialog-title" className="text-lg font-semibold text-ink">
                Update clinical priority
              </h3>
              <p className="text-sm text-ink-secondary num-tabular">
                Token {priorityModalEntry.tokenNumber} — {priorityModalEntry.patientId?.name || 'Walk-in patient'}
              </p>
            </div>

            <p className="text-xs text-ink-secondary bg-canvas border border-line rounded-control p-3 leading-relaxed">
              Urgent and emergency cases move ahead of standard visits immediately. Every change is logged with your account and clinical reason.
            </p>

            <form onSubmit={handleSavePriority} className="space-y-4">
              <div>
                <span className="cf-label">Priority level</span>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'standard', label: 'Standard', active: 'bg-subtle border-ink text-ink' },
                    { id: 'urgent', label: 'Urgent', active: 'bg-triage-urgentBg border-triage-urgent text-triage-urgent' },
                    { id: 'emergency', label: 'Emergency', active: 'bg-triage-emergencyBg border-triage-emergency text-triage-emergency' },
                  ].map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setNewPriority(p.id)}
                      className={`py-2.5 px-3 rounded-control border text-sm font-medium transition-colors ${
                        newPriority === p.id
                          ? p.active
                          : 'bg-surface border-line text-ink-secondary hover:bg-canvas'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="priority-reason" className="cf-label">
                  Clinical reason
                </label>
                <textarea
                  id="priority-reason"
                  rows={3}
                  required={['urgent', 'emergency'].includes(newPriority)}
                  value={priorityReason}
                  onChange={(e) => setPriorityReason(e.target.value)}
                  placeholder="Describe the clinical justification for changing priority"
                  className="cf-input"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPriorityModalEntry(null)}
                  className="cf-btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="cf-btn-primary"
                >
                  {actionLoading ? 'Saving...' : 'Save priority'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DoctorDashboard;
