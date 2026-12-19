import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getSocket } from '../../services/socket';
import api from '../../services/api';
import {
  Clock,
  UserCheck,
  Activity,
  AlertCircle,
  Volume2,
  Building,
  CheckCircle2,
  Calendar,
  ArrowRight,
  Flame,
  Radio,
} from 'lucide-react';
import { PriorityBadge, StatusBadge } from '../../components/common/QueueBadge';

const LiveQueueTrackerPage = () => {
  const { user } = useAuth();
  const [queue, setQueue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isLiveConnected, setIsLiveConnected] = useState(false);
  const [callAlert, setCallAlert] = useState(false);

  const fetchQueue = async () => {
    try {
      const res = await api.get('/queue/my');
      if (res.data.success && res.data.hasActiveQueue) {
        setQueue(res.data.queue);
        if (res.data.queue.queueStatus === 'called') {
          setCallAlert(true);
        }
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

    socket.on('connect', () => setIsLiveConnected(true));
    socket.on('disconnect', () => setIsLiveConnected(false));
    setIsLiveConnected(socket.connected);

    const handleUpdate = () => {
      fetchQueue();
    };

    const handleCalled = (data) => {
      setCallAlert(true);
      fetchQueue();
    };

    socket.on('queue:updated', handleUpdate);
    socket.on('queue:called', handleCalled);
    socket.on('queue:in_progress', handleUpdate);
    socket.on('queue:completed', handleUpdate);

    return () => {
      socket.off('queue:updated', handleUpdate);
      socket.off('queue:called', handleCalled);
      socket.off('queue:in_progress', handleUpdate);
      socket.off('queue:completed', handleUpdate);
    };
  }, []);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 flex justify-center">
        <div className="w-10 h-10 border-4 border-teal-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!queue) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-6">
        <div className="w-16 h-16 rounded-full bg-slate-100 text-slate-400 mx-auto flex items-center justify-center">
          <Clock className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-black text-navy-900">
            No Active Queue Ticket Found
          </h1>
          <p className="text-xs text-slate-500">
            You do not currently have a checked-in queue token for today's clinic schedule.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
          <Link
            to="/patient/appointments"
            className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl shadow-xs transition"
          >
            Check In for Today's Booking
          </Link>
          <Link
            to="/patient/book"
            className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition"
          >
            Book New Appointment
          </Link>
        </div>
      </div>
    );
  }

  const isCalled = queue.queueStatus === 'called';
  const isInConsultation = queue.queueStatus === 'in_progress';
  const isCompleted = queue.queueStatus === 'completed';

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Real-time sync banner */}
      <div className="flex items-center justify-between px-4 py-2 bg-white rounded-2xl border border-slate-200 text-xs shadow-xs">
        <div className="flex items-center gap-2">
          <Radio
            className={`w-4 h-4 ${
              isLiveConnected ? 'text-emerald-500 animate-pulse' : 'text-slate-400'
            }`}
          />
          <span className="font-semibold text-slate-700">
            {isLiveConnected ? 'Live Socket.IO Stream Connected' : 'Connecting to live stream...'}
          </span>
        </div>
        <span className="text-[10px] text-slate-400 font-mono">
          Last Synced: {new Date().toLocaleTimeString()}
        </span>
      </div>

      {/* Called Callout Banner */}
      {isCalled && (
        <div className="bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 text-slate-950 p-6 rounded-3xl shadow-xl space-y-2 text-center animate-bounce">
          <div className="flex items-center justify-center gap-2">
            <Volume2 className="w-6 h-6 text-slate-900" />
            <h2 className="text-xl sm:text-2xl font-black uppercase tracking-wide">
              It is your turn! Please enter {queue.doctorId?.roomNumber || 'the Consultation Room'}
            </h2>
          </div>
          <p className="text-xs font-semibold text-slate-900">
            Doctor {queue.doctorId?.userId?.name} is ready for your consultation.
          </p>
        </div>
      )}

      {/* Main Queue Ticket Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <span className="text-[11px] font-bold text-teal-600 uppercase tracking-wider">
              CareFlow Live Tracker
            </span>
            <h1 className="text-xl sm:text-2xl font-black text-navy-900">
              {queue.visitId?.visitType === 'appointment' ? 'Appointment Token' : 'Walk-in Token'}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <PriorityBadge priority={queue.priorityCategory} />
            <StatusBadge status={queue.queueStatus} />
          </div>
        </div>

        {/* Big Central Token Display */}
        <div className="text-center py-6 bg-gradient-to-b from-teal-50/50 to-white rounded-3xl border border-teal-100 p-6 space-y-3">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">
            Your Token Number
          </span>
          <div className="text-6xl sm:text-7xl font-black text-navy-900 font-mono tracking-tight text-teal-900">
            {queue.tokenNumber}
          </div>
          <p className="text-xs text-slate-500">
            Assigned to: <strong>{queue.doctorId?.userId?.name}</strong> ({queue.departmentId?.name})
          </p>
        </div>

        {/* Dynamic Position & Wait Gauge */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 text-center space-y-1">
            <span className="text-xs font-bold text-slate-500 uppercase">Queue Position</span>
            <p className="text-3xl font-black text-navy-900">
              {isCalled
                ? 'Called to Room'
                : isInConsultation
                ? 'In Consultation'
                : queue.queuePosition !== null
                ? `#${queue.queuePosition}`
                : '1st in Line'}
            </p>
            <p className="text-[11px] text-slate-400">
              {queue.queuePosition === 1 ? 'You are next in line' : 'Patients ahead in this doctor’s line'}
            </p>
          </div>

          <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 text-center space-y-1">
            <span className="text-xs font-bold text-slate-500 uppercase">Estimated Wait</span>
            <p className="text-3xl font-black text-teal-700">
              {queue.estimatedWaitFormatted}
            </p>
            <p className="text-[11px] text-slate-400">
              Computed from doctor pace & triage weighting
            </p>
          </div>
        </div>

        {/* Room & Clinical Details */}
        <div className="p-4 bg-teal-50/70 border border-teal-200/80 rounded-2xl flex items-center justify-between text-xs">
          <div className="space-y-0.5">
            <p className="font-bold text-slate-800">
              Consultation Room / Location:
            </p>
            <p className="text-sm font-black text-teal-800">
              {queue.doctorId?.roomNumber || 'Room 101'} — {queue.departmentId?.floor || '1st Floor'}
            </p>
          </div>
          <Building className="w-8 h-8 text-teal-600/40" />
        </div>

        {/* Helpful waiting instructions */}
        <div className="space-y-2 pt-2 text-xs text-slate-500">
          <p className="font-bold text-slate-700">Waiting Room Guidelines:</p>
          <ul className="list-disc pl-4 space-y-1">
            <li>Please remain in the waiting area or keep this mobile screen open.</li>
            <li>When your token turns to "Called", proceed directly to your assigned suite room.</li>
            <li>If your condition worsens acutely, inform our nursing station immediately for clinical triage assessment.</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default LiveQueueTrackerPage;
