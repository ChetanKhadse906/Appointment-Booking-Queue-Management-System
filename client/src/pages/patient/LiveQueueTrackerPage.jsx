import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getSocket } from '../../services/socket';
import api from '../../services/api';
import { Volume2 } from 'lucide-react';
import { PriorityBadge, StatusBadge } from '../../components/common/QueueBadge';

const LiveQueueTrackerPage = () => {
  const [queue, setQueue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isLiveConnected, setIsLiveConnected] = useState(false);

  const fetchQueue = async () => {
    try {
      const res = await api.get('/queue/my');
      if (res.data.success && res.data.hasActiveQueue) {
        setQueue(res.data.queue);
      } else {
        setQueue(null);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQueue();
    const socket = getSocket();

    const handleConnect = () => setIsLiveConnected(true);
    const handleDisconnect = () => setIsLiveConnected(false);
    const handleUpdate = () => fetchQueue();

    setIsLiveConnected(socket.connected);
    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('queue:updated', handleUpdate);
    socket.on('queue:called', handleUpdate);
    socket.on('queue:in_progress', handleUpdate);
    socket.on('queue:completed', handleUpdate);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('queue:updated', handleUpdate);
      socket.off('queue:called', handleUpdate);
      socket.off('queue:in_progress', handleUpdate);
      socket.off('queue:completed', handleUpdate);
    };
  }, []);

  if (loading) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-sm text-ink-muted">
        Checking your queue status...
      </div>
    );
  }

  if (!queue) {
    return (
      <div className="max-w-lg mx-auto px-4 sm:px-6 py-16">
        <div className="cf-panel p-8 space-y-5 text-center">
          <div className="space-y-1.5">
            <h1 className="text-2xl font-semibold text-ink tracking-[-0.02em]">
              No active queue ticket
            </h1>
            <p className="text-sm text-ink-secondary">
              Check in for today’s appointment or book a new visit to get a token number.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-1">
            <Link to="/patient/appointments" className="cf-btn-primary">
              Check in for a visit
            </Link>
            <Link to="/patient/book" className="cf-btn-secondary">
              Book a visit
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isCalled = queue.queueStatus === 'called';
  const isInConsultation = queue.queueStatus === 'in_progress';

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex items-center justify-between text-xs text-ink-muted">
        <span className="inline-flex items-center gap-2 font-medium text-ink-secondary">
          <span
            className={`w-2 h-2 rounded-full ${
              isLiveConnected ? 'bg-clear live-indicator' : 'bg-line-strong'
            }`}
            aria-hidden="true"
          />
          {isLiveConnected ? 'Updates live' : 'Reconnecting'}
        </span>
        <span className="num-tabular">
          Updated {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>

      {isCalled && (
        <div
          className="bg-triage-urgentBg border-2 border-triage-urgent rounded-panel p-5 flex items-start gap-3"
          role="status"
          aria-live="assertive"
        >
          <Volume2 className="w-5 h-5 text-triage-urgent shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <h2 className="text-base font-semibold text-triage-urgent">
              It is your turn. Please go to {queue.doctorId?.roomNumber || 'the consultation room'}.
            </h2>
            <p className="text-sm text-ink-secondary">
              {queue.doctorId?.userId?.name} is ready to see you.
            </p>
          </div>
        </div>
      )}

      {/* Main Ticket Slip */}
      <section className="bg-surface border border-line-strong rounded-ticket p-7 sm:p-10 space-y-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-semibold text-ink">
              {queue.visitId?.visitType === 'appointment' ? 'Appointment ticket' : 'Walk-in ticket'}
            </h1>
            <p className="text-sm text-ink-muted">
              {queue.departmentId?.name}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <PriorityBadge priority={queue.priorityCategory} />
            <StatusBadge status={queue.queueStatus} />
          </div>
        </div>

        <div className="py-2">
          <p className="text-sm text-ink-muted">Token number</p>
          <p className="text-[4rem] sm:text-[5rem] font-semibold tracking-[-0.04em] leading-none text-ink num-tabular mt-1">
            {queue.tokenNumber}
          </p>
          <p className="text-base text-ink-secondary mt-3">
            {queue.doctorId?.userId?.name}
          </p>
        </div>

        <div className="ticket-divider" />

        <dl className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div>
            <dt className="text-xs text-ink-muted">Position in line</dt>
            <dd className="text-2xl font-semibold text-ink num-tabular mt-1">
              {isCalled
                ? 'Called'
                : isInConsultation
                ? 'In room'
                : queue.queuePosition !== null
                ? `#${queue.queuePosition}`
                : 'Next'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-ink-muted">Estimated wait</dt>
            <dd className="text-2xl font-semibold text-wayfinding-700 num-tabular mt-1">
              {queue.estimatedWaitFormatted}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-ink-muted">Room</dt>
            <dd className="text-2xl font-semibold text-ink mt-1">
              {queue.doctorId?.roomNumber || 'Room 101'}
            </dd>
            <p className="text-xs text-ink-muted mt-0.5">
              {queue.departmentId?.floor || 'Main floor'}
            </p>
          </div>
        </dl>
      </section>

      <div className="space-y-2 text-sm text-ink-secondary max-w-[60ch] pt-1">
        <h2 className="font-semibold text-ink">While you wait</h2>
        <ul className="space-y-1.5 list-disc pl-5">
          <li>Keep this page open or watch the lobby screen for your token number.</li>
          <li>When your status changes to “Called to room,” head directly to the room listed above.</li>
          <li>If your symptoms get worse suddenly, let the nursing desk know immediately.</li>
        </ul>
      </div>
    </div>
  );
};

export default LiveQueueTrackerPage;
