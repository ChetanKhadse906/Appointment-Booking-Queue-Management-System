import React from 'react';
import { Activity, ShieldCheck, HeartPulse, Cloud, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';

const Footer = () => {
  return (
    <footer className="bg-navy-900 text-slate-300 pt-12 pb-8 border-t border-navy-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-10 border-b border-navy-800/80">
          {/* Column 1: Brand & Hackathon */}
          <div className="md:col-span-1 space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-teal-500 flex items-center justify-center text-white font-bold">
                <Activity className="w-5 h-5" />
              </div>
              <span className="font-bold text-lg text-white">CareFlow AI</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Smarter Appointments. Transparent Queues. Better Care.
            </p>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-navy-800 border border-navy-700 rounded text-[11px] text-teal-300 font-medium">
              <Cloud className="w-3.5 h-3.5 text-teal-400" />
              <span>Google Cloud Hackathon Edition</span>
            </div>
          </div>

          {/* Column 2: Patient Services */}
          <div>
            <h3 className="text-xs font-semibold text-white uppercase tracking-wider mb-3">
              Patient Services
            </h3>
            <ul className="space-y-2 text-xs">
              <li>
                <Link to="/patient/book" className="hover:text-teal-400 transition">
                  Book Doctor Consultation
                </Link>
              </li>
              <li>
                <Link to="/public-queue" className="hover:text-teal-400 transition">
                  Live Public Queue Display
                </Link>
              </li>
              <li>
                <Link to="/patient/queue" className="hover:text-teal-400 transition">
                  Token Tracker & Wait Gauge
                </Link>
              </li>
              <li>
                <Link to="/patient/appointments" className="hover:text-teal-400 transition">
                  My Appointment History
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Clinical & Staff Workflows */}
          <div>
            <h3 className="text-xs font-semibold text-white uppercase tracking-wider mb-3">
              Hospital Operations
            </h3>
            <ul className="space-y-2 text-xs">
              <li>
                <Link to="/receptionist/dashboard" className="hover:text-teal-400 transition">
                  Receptionist Check-In Hub
                </Link>
              </li>
              <li>
                <Link to="/receptionist/walk-in" className="hover:text-teal-400 transition">
                  Walk-In Patient Registration
                </Link>
              </li>
              <li>
                <Link to="/doctor/dashboard" className="hover:text-teal-400 transition">
                  Doctor Consultation Console
                </Link>
              </li>
              <li>
                <Link to="/admin/dashboard" className="hover:text-teal-400 transition">
                  Operational Analytics & Audit
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Emergency Notice */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-white uppercase tracking-wider mb-2 flex items-center gap-1.5 text-red-400">
              <HeartPulse className="w-4 h-4" />
              Emergency Escalation
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              CareFlow AI manages non-critical appointments and standard queues. In the event of acute chest pain, major hemorrhage, or unconsciousness, proceed immediately to the Emergency Room.
            </p>
            <p className="text-xs font-bold text-red-300">
              Emergency Hotline: 911 / 112
            </p>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-3">
          <p>© 2026 CareFlow AI. Built with React, Express, MongoDB Atlas & Google Cloud.</p>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1 text-slate-400">
              <ShieldCheck className="w-4 h-4 text-teal-400" />
              Role-Based HIPAA Minded Design
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
