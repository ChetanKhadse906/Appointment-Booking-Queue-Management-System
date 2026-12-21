import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getSocket } from '../../services/socket';
import api from '../../services/api';
import toast from 'react-hot-toast';
import {
  Stethoscope,
  Users,
  Clock,
  Play,
  CheckCircle2,
  PhoneCall,
  AlertTriangle,
  Flame,
  User,
  ShieldAlert,
  Radio,
  FileText,
  Activity,
} from 'lucide-react';
import { PriorityBadge, StatusBadge } from '../../components/common/QueueBadge';

const DoctorDashboard = () => {
  const { user } = useAuth();
  const [queueData, setQueueData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  // Priority Override Modal
  const [priorityModalEntry, setPriorityModalEntry] = useState(null);
  const [newPriority, setNewPriority] = useState('urgent');
  const [priorityReason, setPriorityReason] = useState('');

  const fetchDoctorQueue = async () => {
    if (!user) return;
    try {
      // First ensure we have the doctor's document ID
      let docId = user.doctorId;
      if (!docId && user.doctorProfile) {
        docId = user.doctorProfile._id;
      }
      if (!docId) {
        const meRes = await api.get('/auth/me');
        if (meRes.data.user?.doctorProfile?._id) {
          docId = meRes.data.user.doctorProfile._id;
        }
      }

      if (docId) {
        const res = await api.get(`/queue/doctor/${docId}`);
        if (res.data.success) {
          setQueueData(res.data);
        }
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to load doctor consultation station');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDoctorQueue();

    const socket = getSocket();
    const docId = user?.doctorId || user?.doctorProfile?._id;

    if (docId) {
      socket.emit('join:doctor', docId);
    }

    const handleUpdate = () => {
      fetchDoctorQueue();
    };

    socket.on('queue:updated', handleUpdate);

    return () => {
      if (docId) {
        socket.emit('leave:doctor', docId);
      }
      socket.off('queue:updated', handleUpdate);
    };
  }, [user]);

  // Actions
  const handleCallPatient = async (entryId) => {
    setActionLoading(true);
    try {
      const res = await api.patch(`/queue/${entryId}/call`);
      if (res.data.success) {
        toast.success(`Patient ${res.data.entry.tokenNumber} called to room`);
        fetchDoctorQueue();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to call patient');
    } finally {
      setActionLoading(false);
    }
  };

  const handleStartConsultation = async (entryId) => {
    setActionLoading(true);
    try {
      const res = await api.patch(`/queue/${entryId}/start`);
      if (res.data.success) {
        toast.success(`Consultation started for ${res.data.entry.tokenNumber}`);
        fetchDoctorQueue();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to start consultation');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCompleteConsultation = async (entryId) => {
    setActionLoading(true);
    try {
      const res = await api.patch(`/queue/${entryId}/complete`);
      if (res.data.success) {
        toast.success(`Consultation completed for ${res.data.entry.tokenNumber}`);
        fetchDoctorQueue();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to complete consultation');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSavePriority = async (e) => {
    e.preventDefault();
    if (!priorityModalEntry) return;

    if (['emergency', 'urgent'].includes(newPriority) && priorityReason.trim().length < 5) {
      toast.error('Clinical reason is mandatory for urgent or emergency priority (min 5 chars)');
      return;
    }

    setActionLoading(true);
    try {
      const res = await api.patch(`/queue/${priorityModalEntry._id}/priority`, {
        priorityCategory: newPriority,
        priorityReason,
      });

      if (res.data.success) {
        toast.success(`Clinical priority updated to ${newPriority.toUpperCase()}`);
        setPriorityModalEntry(null);
        setPriorityReason('');
        fetchDoctorQueue();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update priority');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 flex justify-center">
        <div className="w-10 h-10 border-4 border-teal-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const inProgress = queueData?.inProgress;
  const currentlyCalled = queueData?.currentlyCalled;
  const waitingList = queueData?.waitingQueue || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Station Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-navy-900 via-navy-800 to-teal-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl">
        <div className="space-y-1">
          <span className="text-xs font-bold text-teal-400 uppercase tracking-wider flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
            <span>Physician Consultation Console</span>
          </span>
          <h1 className="text-2xl sm:text-3xl font-black">
            {user?.name}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300">
            {queueData?.doctor?.specialization || 'Clinical Specialist'} |{' '}
            <strong className="text-teal-300">{queueData?.doctor?.roomNumber || 'Room 101'}</strong>
          </p>
        </div>

        <div className="flex items-center gap-4 bg-navy-800/80 p-3 rounded-2xl border border-navy-700/80 text-xs">
          <div className="text-center px-3">
            <p className="text-slate-400 font-semibold uppercase">Waiting</p>
            <p className="text-xl font-extrabold text-teal-400">{waitingList.length}</p>
          </div>
          <div className="h-8 w-px bg-slate-700"></div>
          <div className="text-center px-3">
            <p className="text-slate-400 font-semibold uppercase">Completed</p>
            <p className="text-xl font-extrabold text-emerald-400">{queueData?.completedCount || 0}</p>
          </div>
        </div>
      </div>

      {/* Active Consultation Hero Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Card 1: Currently in Progress */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-teal-500 shadow-lg space-y-4 relative overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <span className="text-xs font-bold text-teal-700 uppercase tracking-wider flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-teal-500 animate-ping"></span>
              <span>Active Consultation In Progress</span>
            </span>
            {inProgress && <PriorityBadge priority={inProgress.priorityCategory} />}
          </div>

          {inProgress ? (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-slate-400 uppercase">Token</span>
                  <p className="text-4xl font-black text-navy-900 font-mono">
                    {inProgress.tokenNumber}
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-xs font-semibold text-slate-400 uppercase">Patient</span>
                  <p className="text-base font-bold text-slate-900">
                    {inProgress.patientId?.name || 'Walk-in Patient'}
                  </p>
                  <p className="text-xs text-slate-500">
                    {inProgress.patientId?.phone || inProgress.patientId?.email}
                  </p>
                </div>
              </div>

              {inProgress.priorityReason && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 space-y-0.5">
                  <p className="font-bold flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                    <span>Clinical Priority Justification:</span>
                  </p>
                  <p>{inProgress.priorityReason}</p>
                </div>
              )}

              <button
                type="button"
                disabled={actionLoading}
                onClick={() => handleCompleteConsultation(inProgress._id)}
                className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-sm rounded-xl shadow-md transition flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Finish & Complete Consultation</span>
              </button>
            </div>
          ) : (
            <div className="py-12 text-center text-slate-400 text-xs space-y-1">
              <Stethoscope className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="font-semibold text-slate-500">No active consultation in progress</p>
              <p>Call the next eligible patient below to begin.</p>
            </div>
          )}
        </div>

        {/* Card 2: Currently Called Patient */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <span className="text-xs font-bold text-amber-600 uppercase tracking-wider flex items-center gap-1.5">
              <PhoneCall className="w-3.5 h-3.5" />
              <span>Currently Called (Entering Room)</span>
            </span>
            {currentlyCalled && <PriorityBadge priority={currentlyCalled.priorityCategory} />}
          </div>

          {currentlyCalled ? (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-slate-400 uppercase">Token</span>
                  <p className="text-4xl font-black text-amber-700 font-mono">
                    {currentlyCalled.tokenNumber}
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-xs font-semibold text-slate-400 uppercase">Patient</span>
                  <p className="text-base font-bold text-slate-900">
                    {currentlyCalled.patientId?.name || 'Walk-in Patient'}
                  </p>
                  <p className="text-xs text-slate-500">
                    {currentlyCalled.patientId?.phone || currentlyCalled.patientId?.email}
                  </p>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={actionLoading || inProgress}
                  onClick={() => handleStartConsultation(currentlyCalled._id)}
                  className="flex-1 py-3 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center justify-center gap-1.5"
                >
                  <Play className="w-4 h-4" />
                  <span>Start Consultation</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPriorityModalEntry(currentlyCalled)}
                  className="px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition"
                >
                  Triage Priority
                </button>
              </div>
            </div>
          ) : (
            <div className="py-12 text-center text-slate-400 text-xs space-y-1">
              <Users className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="font-semibold text-slate-500">No patient currently called</p>
              <p>Click "Call Patient" from the waiting queue to summon next patient.</p>
            </div>
          )}
        </div>
      </div>

      {/* Waiting Queue Table with Priority Actions */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden space-y-4">
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
          <div className="space-y-0.5">
            <h2 className="font-bold text-base text-navy-900 flex items-center gap-2">
              <Clock className="w-5 h-5 text-teal-600" />
              <span>Next Eligible Patients in Queue</span>
            </h2>
            <p className="text-xs text-slate-500">
              Deterministic priority: Emergency & Urgent first, followed by balanced scheduled/walk-in FIFO.
            </p>
          </div>
          <span className="text-xs bg-teal-50 text-teal-800 border border-teal-200 px-3 py-1 rounded-full font-bold">
            {waitingList.length} In Line
          </span>
        </div>

        {waitingList.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-6 py-3">Line #</th>
                  <th className="px-6 py-3">Token</th>
                  <th className="px-6 py-3">Patient Name</th>
                  <th className="px-6 py-3">Type</th>
                  <th className="px-6 py-3">Priority</th>
                  <th className="px-6 py-3">Est. Wait</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {waitingList.map((entry) => (
                  <tr key={entry._id} className="hover:bg-slate-50 transition">
                    <td className="px-6 py-4 font-bold text-slate-500">
                      #{entry.queuePosition}
                    </td>
                    <td className="px-6 py-4 font-mono font-black text-sm text-teal-800">
                      {entry.tokenNumber}
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-bold text-slate-900">
                        {entry.patientId?.name || 'Walk-in Patient'}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {entry.patientId?.phone || entry.patientId?.email}
                      </p>
                    </td>
                    <td className="px-6 py-4 font-medium text-slate-600 capitalize">
                      {entry.visitId?.visitType || 'Walk-in'}
                    </td>
                    <td className="px-6 py-4">
                      <PriorityBadge priority={entry.priorityCategory} />
                    </td>
                    <td className="px-6 py-4 font-bold text-teal-700">
                      {entry.estimatedWaitFormatted}
                    </td>
                    <td className="px-6 py-4 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => setPriorityModalEntry(entry)}
                        className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg text-xs transition"
                      >
                        Triage
                      </button>
                      <button
                        type="button"
                        disabled={actionLoading || currentlyCalled}
                        onClick={() => handleCallPatient(entry._id)}
                        className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-bold rounded-lg text-xs shadow-xs transition"
                      >
                        Call
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-12 text-center text-slate-400 text-xs">
            No patients currently waiting in your line. Station is clear!
          </div>
        )}
      </div>

      {/* Clinical Priority Override Modal */}
      {priorityModalEntry && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white max-w-lg w-full rounded-3xl p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-5">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-amber-100 rounded-xl text-amber-700">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-lg text-navy-900">
                  Clinical Priority Override & Triage
                </h3>
                <p className="text-xs text-slate-500">
                  Authorized Clinical Physician Action | Ticket: <strong>{priorityModalEntry.tokenNumber}</strong>
                </p>
              </div>
            </div>

            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-900 space-y-1">
              <p className="font-bold flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-red-600" />
                <span>Clinical Governance & Audit Trail</span>
              </p>
              <p className="text-[11px] leading-relaxed">
                Assigning Urgent or Emergency priority re-orders the live queue ahead of standard patients. Every priority change is permanently logged with your physician ID and reason.
              </p>
            </div>

            <form onSubmit={handleSavePriority} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Select Priority Category *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'standard', label: 'Standard', color: 'border-slate-300' },
                    { id: 'urgent', label: 'Urgent', color: 'border-amber-400' },
                    { id: 'emergency', label: 'Emergency', color: 'border-red-400' },
                  ].map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setNewPriority(p.id)}
                      className={`p-3 rounded-xl border text-xs font-bold transition capitalize ${
                        newPriority === p.id
                          ? 'bg-teal-50 border-teal-600 text-teal-900 shadow-xs'
                          : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Clinical Justification / Reason *
                </label>
                <textarea
                  rows={3}
                  required
                  value={priorityReason}
                  onChange={(e) => setPriorityReason(e.target.value)}
                  placeholder="e.g. Acute dyspnea, suspected fracture with neurovascular deficit, severe persistent migraine..."
                  className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
                ></textarea>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPriorityModalEntry(null)}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="flex-1 py-3 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-md"
                >
                  {actionLoading ? 'Saving...' : 'Apply Clinical Priority'}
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
