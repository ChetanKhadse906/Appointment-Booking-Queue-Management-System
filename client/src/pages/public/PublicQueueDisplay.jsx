import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getSocket } from '../../services/socket';
import api from '../../services/api';
import { Volume2, ArrowLeft } from 'lucide-react';
import { PriorityBadge } from '../../components/common/QueueBadge';

const PublicQueueDisplay = () => {
  const [doctors, setDoctors] = useState([]);
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [queueData, setQueueData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [announcement, setAnnouncement] = useState('');
  const [nowTime, setNowTime] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNowTime(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        const res = await api.get('/doctors');
        if (res.data.success && res.data.doctors.length > 0) {
          setDoctors(res.data.doctors);
          setSelectedDoctorId(res.data.doctors[0]._id);
        } else {
          setLoading(false);
        }
      } catch (e) {
        console.error(e);
        setLoading(false);
      }
    };
    fetchDoctors();
  }, []);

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
    if (!selectedDoctorId) return;
    loadQueue(selectedDoctorId);
    const socket = getSocket();
    socket.emit('join:doctor', selectedDoctorId);

    const handleUpdate = () => loadQueue(selectedDoctorId);
    const handleCalled = (data) => {
      setAnnouncement(
        `Token ${data.tokenNumber}, please go to ${data.roomNumber || 'the consultation room'}.`
      );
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
  }, [selectedDoctorId]);

  const currentDoctor = doctors.find((d) => d._id === selectedDoctorId);
  const activeToken = queueData?.currentlyCalled || queueData?.inProgress;

  return (
    <div className="min-h-screen bg-[#16202A] text-[#F4F5F2] flex flex-col">
      {/* Top signage bar */}
      <header className="border-b border-white/10 px-6 sm:px-10 py-5">
        <div className="max-w-[1440px] mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-5">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-sm text-white/60 hover:text-white transition-colors"
              aria-label="Back to CareFlow home"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Home</span>
            </Link>
            <div className="h-5 w-px bg-white/15 hidden sm:block" />
            <div>
              <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-white">
                CareFlow lobby display
              </h1>
              <p className="text-xs text-white/60 num-tabular">
                Updated live as rooms open, {nowTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <label htmlFor="tv-doctor-select" className="text-sm text-white/70 shrink-0">
              Room
            </label>
            <select
              id="tv-doctor-select"
              value={selectedDoctorId}
              onChange={(e) => {
                setSelectedDoctorId(e.target.value);
                setLoading(true);
              }}
              className="bg-[#1F2D3A] text-white text-sm font-medium px-3.5 py-2 rounded-control border border-white/20 focus:outline-none focus:border-[#7BB0DE]"
            >
              {doctors.map((doc) => (
                <option key={doc._id} value={doc._id}>
                  {doc.roomNumber} — {doc.userId?.name} ({doc.departmentId?.name})
                </option>
              ))}
            </select>
          </div>
        </div>
      </header>

      {/* Call announcement bar */}
      {announcement && (
        <div
          className="bg-[#D97706] text-[#16202A] px-6 sm:px-10 py-4"
          role="status"
          aria-live="assertive"
        >
          <div className="max-w-[1440px] mx-auto flex items-center justify-center gap-3 text-lg sm:text-2xl font-semibold">
            <Volume2 className="w-6 h-6 shrink-0" />
            <span className="num-tabular">{announcement}</span>
          </div>
        </div>
      )}

      {/* Main lobby board */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-6 sm:px-10 py-8 sm:py-12">
        {loading ? (
          <div className="h-64 flex items-center justify-center text-white/60 text-base">
            Loading waiting room queue...
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 h-full">
            {/* Now serving — dominant high-contrast panel */}
            <section className="lg:col-span-7 flex flex-col justify-between bg-[#1D2A36] border border-white/10 rounded-ticket p-8 sm:p-12">
              <div className="flex items-baseline justify-between gap-4 border-b border-white/10 pb-5">
                <h2 className="text-base sm:text-lg font-medium text-white/75">
                  Now serving
                </h2>
                <span className="text-base sm:text-xl font-semibold text-[#8EC0EA]">
                  {currentDoctor?.roomNumber || 'Room unassigned'}
                </span>
              </div>

              {activeToken ? (
                <div className="py-10 sm:py-14 space-y-5">
                  <p className="text-[4.5rem] sm:text-[6.5rem] lg:text-[7.5rem] font-semibold tracking-[-0.04em] leading-none text-white num-tabular">
                    {activeToken.tokenNumber}
                  </p>
                  <div className="space-y-1">
                    <p className="text-xl sm:text-2xl font-medium text-[#8EC0EA]">
                      {queueData?.currentlyCalled
                        ? `Please proceed to ${currentDoctor?.roomNumber || 'the doctor room'}`
                        : 'Consultation in progress'}
                    </p>
                    <p className="text-base text-white/65">
                      {currentDoctor?.userId?.name}, {currentDoctor?.specialization}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="py-16 space-y-2">
                  <p className="text-3xl sm:text-4xl font-semibold text-white/85">
                    Ready for the next patient
                  </p>
                  <p className="text-base text-white/55">
                    Please keep an eye on this screen for your token number.
                  </p>
                </div>
              )}

              <dl className="grid grid-cols-3 gap-6 pt-6 border-t border-white/10">
                <div>
                  <dt className="text-sm text-white/55">Waiting</dt>
                  <dd className="text-2xl sm:text-3xl font-semibold text-white num-tabular mt-1">
                    {queueData?.totalWaiting || 0}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm text-white/55">Seen today</dt>
                  <dd className="text-2xl sm:text-3xl font-semibold text-white num-tabular mt-1">
                    {queueData?.completedCount || 0}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm text-white/55">Typical visit</dt>
                  <dd className="text-2xl sm:text-3xl font-semibold text-white num-tabular mt-1">
                    {currentDoctor?.averageConsultationMinutes || 15} min
                  </dd>
                </div>
              </dl>
            </section>

            {/* Up next list — crisp ruled board */}
            <section className="lg:col-span-5 flex flex-col">
              <div className="flex items-baseline justify-between border-b border-white/20 pb-4 mb-2">
                <h2 className="text-lg font-semibold text-white">Up next</h2>
                <span className="text-sm text-white/60 num-tabular">
                  {queueData?.waitingQueue?.length || 0} waiting
                </span>
              </div>

              {queueData?.waitingQueue?.length > 0 ? (
                <ol className="divide-y divide-white/10 flex-1 overflow-y-auto">
                  {queueData.waitingQueue.map((item, idx) => (
                    <li
                      key={item._id}
                      className={`py-5 px-3 flex items-center justify-between gap-4 ${
                        idx === 0 ? 'bg-white/[0.04]' : ''
                      }`}
                    >
                      <div className="flex items-baseline gap-5">
                        <span className="text-sm font-medium text-white/50 w-6 num-tabular">
                          {item.queuePosition}
                        </span>
                        <div>
                          <p className="text-2xl sm:text-3xl font-semibold text-white num-tabular tracking-tight">
                            {item.tokenNumber}
                          </p>
                          <p className="text-xs text-white/55 mt-0.5">
                            {item.visitId?.visitType === 'appointment' ? 'Appointment' : 'Walk-in'}
                          </p>
                        </div>
                      </div>

                      <div className="text-right space-y-1.5">
                        <p className="text-sm font-medium text-[#8EC0EA] num-tabular">
                          {item.estimatedWaitFormatted}
                        </p>
                        {item.priorityCategory !== 'standard' && (
                          <PriorityBadge priority={item.priorityCategory} />
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
              ) : (
                <div className="py-16 text-white/50 text-base">
                  No patients are waiting for this room right now.
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
};

export default PublicQueueDisplay;
