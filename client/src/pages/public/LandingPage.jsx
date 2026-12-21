import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Clock,
  ShieldCheck,
  Activity,
  ArrowRight,
  CheckCircle,
  Users,
  Stethoscope,
  Sparkles,
  Tv,
  HeartPulse,
  Flame,
} from 'lucide-react';
import api from '../../services/api';

const LandingPage = () => {
  const [departments, setDepartments] = useState([]);
  const [stats, setStats] = useState({
    waiting: 2,
    doctors: 4,
    departments: 5,
    avgWait: '12 mins',
  });

  useEffect(() => {
    const fetchLandingData = async () => {
      try {
        const deptRes = await api.get('/departments');
        if (deptRes.data.success) {
          setDepartments(deptRes.data.departments);
        }
      } catch (e) {
        // Fallback gracefully
      }
    };
    fetchLandingData();
  }, []);

  return (
    <div className="space-y-16 pb-20">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-20 lg:pt-20 lg:pb-28 bg-gradient-to-b from-teal-50/70 via-white to-slate-50 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-3xl mx-auto space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-100 text-teal-800 text-xs font-bold tracking-wide uppercase shadow-xs">
              <Sparkles className="w-3.5 h-3.5 text-teal-600" />
              <span>Google Cloud Hackathon — Healthcare Theme</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-navy-900 tracking-tight leading-tight">
              Smarter Appointments. <br />
              <span className="text-teal-600">Transparent Queues.</span> <br />
              Better Care.
            </h1>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto">
              CareFlow AI eliminates crowded waiting rooms and erratic scheduling with automated slot allocation, deterministic clinical priority queueing, and live Socket.IO position tracking.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
              <Link
                to="/patient/book"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl shadow-md shadow-teal-600/30 transition transform hover:-translate-y-0.5 text-sm sm:text-base"
              >
                <Calendar className="w-4 h-4" />
                <span>Book an Appointment</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <Link
                to="/patient/queue"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-white hover:bg-slate-50 text-navy-900 font-bold rounded-xl border border-slate-300 shadow-sm transition text-sm sm:text-base"
              >
                <Clock className="w-4 h-4 text-teal-600" />
                <span>Track Your Queue Token</span>
              </Link>

              <Link
                to="/public-queue"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3.5 bg-navy-800 hover:bg-navy-900 text-white font-bold rounded-xl shadow-sm transition text-sm sm:text-base"
              >
                <Tv className="w-4 h-4 text-teal-400" />
                <span>Waiting Room TV Board</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Background decorative grid */}
        <div className="absolute inset-0 bg-[radial-gradient(#0d9488_1px,transparent_1px)] [background-size:24px_24px] opacity-10 pointer-events-none"></div>
      </section>

      {/* Live Value Metrics Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-10 relative z-20">
        <div className="bg-white rounded-2xl shadow-xl border border-slate-200/80 p-6 grid grid-cols-2 lg:grid-cols-4 gap-6 text-center divide-y lg:divide-y-0 lg:divide-x divide-slate-100">
          <div className="pt-2 lg:pt-0">
            <p className="text-3xl font-black text-teal-600">0%</p>
            <p className="text-xs font-semibold text-slate-500 mt-1 uppercase tracking-wider">
              Double-Booking Collisions
            </p>
          </div>
          <div className="pt-2 lg:pt-0">
            <p className="text-3xl font-black text-navy-900">~12 min</p>
            <p className="text-xs font-semibold text-slate-500 mt-1 uppercase tracking-wider">
              Dynamic Wait Estimation
            </p>
          </div>
          <div className="pt-4 lg:pt-0">
            <p className="text-3xl font-black text-teal-600">&lt; 100ms</p>
            <p className="text-xs font-semibold text-slate-500 mt-1 uppercase tracking-wider">
              Live Socket.IO Sync
            </p>
          </div>
          <div className="pt-4 lg:pt-0">
            <p className="text-3xl font-black text-navy-900">100%</p>
            <p className="text-xs font-semibold text-slate-500 mt-1 uppercase tracking-wider">
              Clinical Priority Audit Trail
            </p>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <span className="text-xs font-bold uppercase tracking-wider text-teal-600 bg-teal-50 px-3 py-1 rounded-full border border-teal-200">
            Streamlined Hospital Workflow
          </span>
          <h2 className="text-3xl font-black text-navy-900">
            How CareFlow AI Works
          </h2>
          <p className="text-sm text-slate-600">
            A cohesive patient journey connecting online bookings, walk-in arrivals, and doctor consultations.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Step 1 */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs hover:border-teal-400 transition space-y-4">
            <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center font-black text-lg border border-teal-100">
              1
            </div>
            <h3 className="font-bold text-lg text-navy-900">Book or Walk In</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Book real slots online with instant confirmation or register at reception upon arrival. Each patient receives a unique token (A-001 or W-001).
            </p>
          </div>

          {/* Step 2 */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs hover:border-teal-400 transition space-y-4">
            <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center font-black text-lg border border-teal-100">
              2
            </div>
            <h3 className="font-bold text-lg text-navy-900">Deterministic Clinical Queue</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              CareFlow balances appointments and walk-ins fairly while honoring clinician-assigned Urgent priorities and immediate Emergency escalations.
            </p>
          </div>

          {/* Step 3 */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs hover:border-teal-400 transition space-y-4">
            <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center font-black text-lg border border-teal-100">
              3
            </div>
            <h3 className="font-bold text-lg text-navy-900">Live Real-time Tracking</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Patients track their queue position, doctor room, and live wait time on mobile or clinic TV displays without crowding reception desks.
            </p>
          </div>
        </div>
      </section>

      {/* Clinical Safety Callout */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-gradient-to-r from-navy-900 via-navy-800 to-slate-900 text-white p-8 lg:p-12 shadow-xl border border-navy-700 relative overflow-hidden">
          <div className="relative z-10 max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/20 text-red-300 text-xs font-bold border border-red-400/30">
              <Flame className="w-3.5 h-3.5 text-red-400" />
              <span>Strict Clinical Safety Guardrail</span>
            </div>
            <h3 className="text-2xl sm:text-3xl font-bold">
              AI Never Makes Autonomous Triage Decisions
            </h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              In accordance with ethical healthcare standards, CareFlow AI strictly reserves clinical priority upgrades to authorized clinical doctors and nurses. AI is employed purely for administrative navigation, department lookup, and queue transparency.
            </p>
          </div>
        </div>
      </section>

      {/* Medical Departments Directory */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-teal-600">Clinical Specialties</span>
            <h2 className="text-2xl sm:text-3xl font-black text-navy-900 mt-1">
              Active Hospital Departments
            </h2>
          </div>
          <Link
            to="/patient/book"
            className="text-sm font-bold text-teal-600 hover:text-teal-700 flex items-center gap-1.5"
          >
            <span>Book with a Specialist</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {departments.map((dept) => (
            <div
              key={dept._id}
              className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs hover:shadow-md transition space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 bg-teal-50 text-teal-800 text-xs font-bold rounded-lg border border-teal-100 uppercase tracking-wide">
                  {dept.code}
                </span>
                <span className="text-xs text-slate-500 font-medium">{dept.floor}</span>
              </div>
              <h3 className="font-bold text-lg text-navy-900">{dept.name}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{dept.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Demo Credentials Quick Switcher Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-teal-50 border border-teal-200 rounded-2xl p-6 text-slate-800 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="space-y-1 text-center md:text-left">
            <h4 className="font-bold text-base text-teal-900 flex items-center gap-2 justify-center md:justify-start">
              <Sparkles className="w-4 h-4 text-teal-600" />
              <span>Ready for Hackathon Demonstration?</span>
            </h4>
            <p className="text-xs text-teal-700">
              Test each role instantly with 1-click credentials on the sign-in page.
            </p>
          </div>
          <Link
            to="/login"
            className="px-5 py-2.5 bg-teal-700 hover:bg-teal-800 text-white font-bold text-sm rounded-xl shadow-xs transition"
          >
            Open 1-Click Login Tester
          </Link>
        </div>
      </section>
    </div>
  );
};

export default LandingPage;
