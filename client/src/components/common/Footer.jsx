import React from 'react';
import { Link } from 'react-router-dom';

const Footer = () => {
  return (
    <footer className="no-print bg-surface border-t border-line text-ink-secondary mt-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-line">
          <div className="md:col-span-4 space-y-2.5">
            <p className="font-semibold text-base text-ink">CareFlow Medical Center</p>
            <p className="text-sm text-ink-muted leading-relaxed max-w-[34ch]">
              Outpatient scheduling, front-desk walk-in check-in, and clear waiting room updates.
            </p>
            <p className="text-sm text-ink-muted num-tabular">
              Hours: Monday to Friday, 9:00 AM to 5:00 PM
            </p>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <h3 className="text-sm font-semibold text-ink">Patients</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/patient/book" className="hover:text-wayfinding-600 transition-colors">
                  Book a visit
                </Link>
              </li>
              <li>
                <Link to="/patient/queue" className="hover:text-wayfinding-600 transition-colors">
                  Track your queue
                </Link>
              </li>
              <li>
                <Link to="/patient/appointments" className="hover:text-wayfinding-600 transition-colors">
                  My appointments
                </Link>
              </li>
              <li>
                <Link to="/public-queue" className="hover:text-wayfinding-600 transition-colors">
                  Lobby display board
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-2.5">
            <h3 className="text-sm font-semibold text-ink">Staff</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/receptionist/dashboard" className="hover:text-wayfinding-600 transition-colors">
                  Front desk
                </Link>
              </li>
              <li>
                <Link to="/receptionist/walk-in" className="hover:text-wayfinding-600 transition-colors">
                  Walk-in intake
                </Link>
              </li>
              <li>
                <Link to="/doctor/dashboard" className="hover:text-wayfinding-600 transition-colors">
                  Doctor queue
                </Link>
              </li>
              <li>
                <Link to="/admin/dashboard" className="hover:text-wayfinding-600 transition-colors">
                  Administration
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <h3 className="text-sm font-semibold text-triage-emergency">Emergency care</h3>
            <p className="text-sm text-ink-muted leading-relaxed">
              This portal covers scheduled and routine clinic visits. For life-threatening symptoms, call emergency services or visit the nearest emergency department.
            </p>
            <p className="text-sm font-semibold text-ink num-tabular">
              Emergency line: 911 / 112
            </p>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-ink-muted">
          <p>CareFlow Medical Center, 2026</p>
          <p>Clinical priority changes are restricted to authorized medical staff.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
