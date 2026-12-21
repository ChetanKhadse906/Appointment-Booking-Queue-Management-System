import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';

const fallbackDepartments = [
  {
    _id: 'fallback-1',
    code: 'GEN',
    name: 'General Medicine',
    floor: '1st floor',
    description: 'Primary care visits, ongoing conditions, and routine check-ups.',
  },
  {
    _id: 'fallback-2',
    code: 'CARD',
    name: 'Cardiology',
    floor: '2nd floor',
    description: 'Heart health evaluations, blood pressure management, and follow-ups.',
  },
  {
    _id: 'fallback-3',
    code: 'ORTH',
    name: 'Orthopedics',
    floor: '2nd floor',
    description: 'Bone, joint, and muscle injuries as well as mobility consultations.',
  },
  {
    _id: 'fallback-4',
    code: 'PED',
    name: 'Pediatrics',
    floor: '1st floor',
    description: 'Preventive care and illness visits for infants, children, and teens.',
  },
];

const LandingPage = () => {
  const [departments, setDepartments] = useState([]);

  useEffect(() => {
    const fetchDepartments = async () => {
      try {
        const res = await api.get('/departments');
        if (res.data.success && res.data.departments.length > 0) {
          setDepartments(res.data.departments);
        }
      } catch {
        // Leave fallback list visible when backend is unreachable
      }
    };
    fetchDepartments();
  }, []);

  const displayedDepartments = departments.length > 0 ? departments : fallbackDepartments;

  return (
    <div className="pb-12">
      {/* Asymmetric hero: plain wayfinding statement + physical queue slip */}
      <section className="border-b border-line bg-surface">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            <div className="lg:col-span-7 space-y-6 hero-enter">
              <h1 className="text-[2.25rem] sm:text-[3rem] lg:text-[3.35rem] font-semibold text-ink tracking-[-0.03em] leading-[1.08] max-w-[16ch]">
                Clear clinic appointments and live waiting queues.
              </h1>

              <p className="text-base sm:text-[17px] text-ink-secondary leading-[1.6] max-w-[54ch]">
                Book an open time slot before you leave home, or check in at the front desk as a walk-in. Follow your token number, room assignment, and wait estimate without crowding the lobby.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link to="/patient/book" className="cf-btn-primary px-6 py-3">
                  Book a visit
                </Link>
                <Link to="/patient/queue" className="cf-btn-secondary px-5 py-3">
                  Track your queue
                </Link>
                <Link
                  to="/public-queue"
                  className="cf-btn-quiet px-3 py-3 text-wayfinding-700 hover:text-wayfinding-800"
                >
                  Open lobby display
                </Link>
              </div>
            </div>

            {/* Single memorable object: a sample clinic queue ticket slip */}
            <div className="lg:col-span-5 hero-enter-delayed">
              <div
                className="bg-canvas border border-line-strong rounded-ticket p-6 sm:p-7 max-w-sm lg:ml-auto"
                aria-label="Example queue ticket preview"
              >
                <div className="flex items-center justify-between text-xs text-ink-muted pb-4">
                  <span>Sample queue ticket</span>
                  <span className="inline-flex items-center gap-1.5 text-wayfinding-700 font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-wayfinding-600 live-indicator" aria-hidden="true" />
                    Waiting
                  </span>
                </div>

                <div className="py-2">
                  <p className="text-sm text-ink-secondary">Token</p>
                  <p className="text-[3.25rem] sm:text-[3.75rem] font-semibold tracking-[-0.03em] leading-none text-ink num-tabular mt-1">
                    A-014
                  </p>
                  <p className="text-sm font-medium text-ink mt-4">
                    Dr. Michael Chen
                  </p>
                  <p className="text-sm text-ink-muted">
                    General Medicine, Room 204
                  </p>
                </div>

                <div className="ticket-divider my-5" />

                <dl className="grid grid-cols-2 gap-y-3 text-sm">
                  <div>
                    <dt className="text-ink-muted text-xs">Line position</dt>
                    <dd className="font-semibold text-ink num-tabular mt-0.5">2nd in line</dd>
                  </div>
                  <div>
                    <dt className="text-ink-muted text-xs">Estimated wait</dt>
                    <dd className="font-semibold text-wayfinding-700 num-tabular mt-0.5">About 15 min</dd>
                  </div>
                  <div>
                    <dt className="text-ink-muted text-xs">Visit type</dt>
                    <dd className="font-medium text-ink mt-0.5">Appointment</dd>
                  </div>
                  <div>
                    <dt className="text-ink-muted text-xs">Priority</dt>
                    <dd className="font-medium text-ink mt-0.5">Standard</dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How a visit moves — genuine sequence, no card wrappers */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
        <div className="max-w-[54ch] mb-10">
          <h2 className="text-2xl sm:text-[1.75rem] font-semibold text-ink tracking-[-0.02em]">
            How a visit moves from arrival to room
          </h2>
          <p className="text-sm sm:text-base text-ink-secondary mt-2 leading-relaxed">
            Scheduled appointments and walk-ins share one orderly queue per doctor, updated as each consultation starts and finishes.
          </p>
        </div>

        <ol className="grid grid-cols-1 md:grid-cols-3 gap-10 border-t border-line pt-8">
          <li className="space-y-2.5">
            <span className="text-sm font-semibold text-wayfinding-600 num-tabular">01</span>
            <h3 className="text-base font-semibold text-ink">Book a time or check in</h3>
            <p className="text-sm text-ink-secondary leading-[1.6] max-w-[38ch]">
              Choose a department, doctor, and open time slot online. When you arrive, check in from your phone or at reception to get a token like A-014 or W-003.
            </p>
          </li>
          <li className="space-y-2.5">
            <span className="text-sm font-semibold text-wayfinding-600 num-tabular">02</span>
            <h3 className="text-base font-semibold text-ink">Held in clinical priority order</h3>
            <p className="text-sm text-ink-secondary leading-[1.6] max-w-[38ch]">
              Standard visits follow arrival order. When a doctor flags an urgent or emergency case, that patient moves to the front with a recorded clinical reason.
            </p>
          </li>
          <li className="space-y-2.5">
            <span className="text-sm font-semibold text-wayfinding-600 num-tabular">03</span>
            <h3 className="text-base font-semibold text-ink">Called when the room is ready</h3>
            <p className="text-sm text-ink-secondary leading-[1.6] max-w-[38ch]">
              Watch your position and estimated wait adjust automatically on your phone or on the lobby screen. Proceed straight to your room when called.
            </p>
          </li>
        </ol>
      </section>

      {/* Departments ledger — architectural directory rows */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-16 sm:pb-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl sm:text-[1.75rem] font-semibold text-ink tracking-[-0.02em]">
              Departments
            </h2>
            <p className="text-sm text-ink-secondary mt-1">
              Find where each clinic specialty is located and schedule directly.
            </p>
          </div>
          <Link to="/patient/book" className="text-sm font-medium text-wayfinding-600 hover:text-wayfinding-800 hover:underline shrink-0">
            See open appointment times
          </Link>
        </div>

        <div className="border-t border-line-strong bg-surface rounded-b-panel overflow-hidden">
          {displayedDepartments.map((dept) => (
            <div
              key={dept._id}
              className="grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-6 px-5 py-5 border-b border-line items-baseline hover:bg-canvas/60 transition-colors"
            >
              <div className="md:col-span-4 flex items-baseline gap-3">
                <h3 className="text-base font-semibold text-ink">{dept.name}</h3>
                <span className="text-xs text-ink-muted font-medium">{dept.code}</span>
              </div>
              <p className="md:col-span-6 text-sm text-ink-secondary leading-relaxed max-w-[60ch]">
                {dept.description}
              </p>
              <div className="md:col-span-2 md:text-right text-sm text-ink-muted">
                {dept.floor}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Priority governance note & role sign-in strip */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 border-t border-line pt-12 items-start">
          <div className="lg:col-span-7 space-y-2.5">
            <h2 className="text-lg font-semibold text-ink">
              People decide clinical priority, not software
            </h2>
            <p className="text-sm text-ink-secondary leading-[1.65] max-w-[62ch]">
              The clinic guide only answers questions about hours, departments, and booking steps. Changing a patient’s queue priority to urgent or emergency is strictly reserved for authorized doctors and administrators, with a written clinical reason saved in the visit log.
            </p>
          </div>

          <div className="lg:col-span-5 cf-panel p-6 space-y-3">
            <h3 className="text-base font-semibold text-ink">Explore the clinic portals</h3>
            <p className="text-sm text-ink-secondary leading-relaxed">
              Sign in as a patient, receptionist, doctor, or administrator using ready-made sample accounts.
            </p>
            <div className="pt-1">
              <Link to="/login" className="cf-btn-secondary">
                Sign in with a demo account
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default LandingPage;
