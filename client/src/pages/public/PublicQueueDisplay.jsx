import React, { useEffect, useState } from 'react';
import { getSocket } from '../../services/socket';
import api from '../../services/api';
import { Tv, Volume2, Clock, CheckCircle2, UserCheck, Flame } from 'lucide-react';
import { PriorityBadge } from '../../components/common/QueueBadge';

const PublicQueueDisplay = () => {
  const [doctors, setDoctors] = useState([]);
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [queueData, setQueueData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [announcement, setAnnouncement] = useState('');

  // Fetch doctors on mount
  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        const res = await api.get('/doctors');
        if (res.data.success && res.data.doctors.length > 0) {
          setDoctors(res.data.doctors);
          setSelectedDoctorId(res.data.doctors[0]._id);
        }
      } catch (e) {
        console.error(e);
      }
    };
    fetchDoctors();
  }, []);

  // Fetch queue data for selected doctor
  const loadQueue = async (docId) => {
    if (!docId) return;
    try {
      const res = await api.get(`/queue/doctor/${docId}`);
      if (res.data.success) {
        setQueueData(res.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedDoctorId) {
      loadQueue(selectedDoctorId);
      const socket = getSocket();
      socket.emit('join:doctor', selectedDoctorId);

      const handleUpdate = () => {
        loadQueue(selectedDoctorId);
      };

      const handleCalled = (data) => {
        setAnnouncement(`🔔 Token ${data.tokenNumber} please proceed to ${data.roomNumber || 'Consultation Room'}!`);
        setTimeout(() => setAnnouncement(''), 12000);
        loadQueue(selectedDoctorId);
      };

      socket.on('queue:updated', handleUpdate);
      socket.on('queue:called', handleCalled);

      return () => {
        socket.emit('leave:doctor', selectedDoctorId);
        socket.off('queue:updated', handleUpdate);
        socket.off('queue:called', handleCalled);
      };
    }
  }, [selectedDoctorId]);

  const currentDoctor = doctors.find((d) => d._id === selectedDoctorId);

  return (
    <div className="min-h-screen bg-slate-900 text-white p-4 sm:p-8 space-y-6">
      {/* Top Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-teal-500 rounded-xl text-slate-900 shadow-md shadow-teal-500/20">
            <Tv className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white flex items-center gap-2">
              CareFlow Waiting Room Display
              <span className="text-xs bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">
                Live Broadcast
              </span>
            </h1>
            <p className="text-xs text-slate-400">
              Real-time patient call announcements and queue transparency
            </p>
          </div>
        </div>

        {/* Doctor selector for TV mode */}
        <div className="flex items-center gap-2 bg-slate-800 p-1.5 rounded-xl border border-slate-700">
          <label className="text-xs text-slate-400 pl-2 font-medium">Doctor Station:</label>
          <select
            value={selectedDoctorId}
            onChange={(e) => {
              setSelectedDoctorId(e.target.value);
              setLoading(true);
            }}
            className="bg-slate-900 text-white text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-700 focus:outline-none focus:ring-1 focus:ring-teal-500"
          >
            {doctors.map((doc) => (
              <option key={doc._id} value={doc._id}>
                {doc.userId?.name} ({doc.departmentId?.name}) - {doc.roomNumber}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Audio/Visual Call Announcement Flash Banner */}
      {announcement && (
        <div className="bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 text-slate-950 p-4 rounded-2xl shadow-2xl flex items-center justify-center gap-3 text-lg font-black tracking-wide animate-bounce">
          <Volume2 className="w-7 h-7 text-slate-900 animate-pulse" />
          <span>{announcement}</span>
        </div>
      )}

      {/* Main Grid: Now Serving Hero & Up Next Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Currently Serving / In Consultation (7 Cols) */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-gradient-to-br from-slate-800/90 to-slate-800/40 rounded-3xl p-6 sm:p-8 border border-slate-700/80 shadow-2xl relative overflow-hidden space-y-6">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold tracking-widest text-teal-400 uppercase">
                Currently Serving
              </span>
              <span className="text-xs font-bold text-slate-400">
                {currentDoctor?.roomNumber || 'Room 101'}
              </span>
            </div>

            {queueData?.currentlyCalled || queueData?.inProgress ? (
              <div className="text-center py-6 space-y-4">
                <div className="inline-block p-4 sm:p-6 bg-teal-500/10 border-2 border-teal-500 rounded-3xl">
                  <span className="text-6xl sm:text-7xl lg:text-8xl font-black text-teal-400 tracking-tight font-mono">
                    {queueData?.currentlyCalled?.tokenNumber || queueData?.inProgress?.tokenNumber}
                  </span>
                </div>

                <div>
                  <h3 className="text-2xl font-bold text-white">
                    {queueData?.currentlyCalled
                      ? 'Please Enter Doctor Suite'
                      : 'Consultation In Progress'}
                  </h3>
                  <p className="text-sm text-slate-400 mt-1">
                    Doctor: <strong className="text-white">{currentDoctor?.userId?.name}</strong> |{' '}
                    {currentDoctor?.specialization}
                  </p>
                </div>
              </div>
            ) : (
              <div className="text-center py-16 space-y-3">
                <div className="w-16 h-16 rounded-2xl bg-slate-700/40 text-slate-400 mx-auto flex items-center justify-center">
                  <UserCheck className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold text-slate-300">Station Available</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Doctor is ready to call the next patient in line.
                </p>
              </div>
            )}

            {/* Quick Station Stats */}
            <div className="grid grid-cols-3 gap-3 pt-4 border-t border-slate-700/60 text-center">
              <div className="p-3 bg-slate-900/60 rounded-xl">
                <p className="text-xs text-slate-400 uppercase font-semibold">In Line</p>
                <p className="text-xl font-extrabold text-teal-400 mt-0.5">
                  {queueData?.totalWaiting || 0}
                </p>
              </div>
              <div className="p-3 bg-slate-900/60 rounded-xl">
                <p className="text-xs text-slate-400 uppercase font-semibold">Seen Today</p>
                <p className="text-xl font-extrabold text-emerald-400 mt-0.5">
                  {queueData?.completedCount || 0}
                </p>
              </div>
              <div className="p-3 bg-slate-900/60 rounded-xl">
                <p className="text-xs text-slate-400 uppercase font-semibold">Avg Pace</p>
                <p className="text-xl font-extrabold text-slate-200 mt-0.5">
                  {currentDoctor?.averageConsultationMinutes || 15}m
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Up Next Waiting Board (5 Cols) */}
        <div className="lg:col-span-5 bg-slate-800/60 rounded-3xl p-6 border border-slate-700/80 shadow-2xl flex flex-col">
          <div className="flex items-center justify-between pb-4 border-b border-slate-700">
            <h3 className="font-bold text-base text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-teal-400" />
              <span>Up Next in Line</span>
            </h3>
            <span className="text-xs bg-slate-700 text-slate-300 px-2.5 py-1 rounded-full font-bold">
              {queueData?.waitingQueue?.length || 0} Waiting
            </span>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-700/50 mt-2 space-y-1">
            {queueData?.waitingQueue?.length > 0 ? (
              queueData.waitingQueue.map((item, index) => (
                <div
                  key={item._id}
                  className={`py-3 px-3 rounded-xl flex items-center justify-between transition ${
                    index === 0
                      ? 'bg-teal-950/40 border border-teal-500/30'
                      : 'hover:bg-slate-750'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-lg bg-slate-900 font-bold text-xs flex items-center justify-center text-teal-400 border border-slate-700">
                      #{item.queuePosition}
                    </span>
                    <div>
                      <p className="font-mono text-lg font-black tracking-wide text-white">
                        {item.tokenNumber}
                      </p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[11px] text-slate-400">
                          {item.visitId?.visitType === 'appointment' ? 'Appointment' : 'Walk-in'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="text-xs font-bold text-teal-300">
                      {item.estimatedWaitFormatted}
                    </p>
                    <div className="mt-1">
                      <PriorityBadge priority={item.priorityCategory} />
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-16 text-center text-slate-500 text-xs">
                No patients currently in the waiting line for this station.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PublicQueueDisplay;
