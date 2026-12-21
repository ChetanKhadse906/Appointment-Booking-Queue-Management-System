import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { LogOut, Menu, X } from 'lucide-react';

const CareFlowMark = () => (
  <svg
    width="26"
    height="26"
    viewBox="0 0 26 26"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <rect width="26" height="26" rx="6" fill="#1B4D7E" />
    <path
      d="M5 13H9L11.5 7.5L14.5 18.5L17 13H21"
      stroke="#FFFFFF"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const Navbar = ({ onOpenAI }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const getDashboardPath = () => {
    if (!user) return '/login';
    switch (user.role) {
      case 'admin':
        return '/admin/dashboard';
      case 'doctor':
        return '/doctor/dashboard';
      case 'receptionist':
        return '/receptionist/dashboard';
      case 'patient':
      default:
        return '/patient/dashboard';
    }
  };

  const navLinks = [
    { label: 'Lobby display', path: '/public-queue' },
  ];

  if (user) {
    if (user.role === 'patient') {
      navLinks.unshift(
        { label: 'Overview', path: '/patient/dashboard' },
        { label: 'Book visit', path: '/patient/book' },
        { label: 'Appointments', path: '/patient/appointments' },
        { label: 'Live queue', path: '/patient/queue' }
      );
    } else if (user.role === 'doctor') {
      navLinks.unshift({ label: 'Consultation queue', path: '/doctor/dashboard' });
    } else if (user.role === 'receptionist') {
      navLinks.unshift(
        { label: 'Front desk', path: '/receptionist/dashboard' },
        { label: 'Register walk-in', path: '/receptionist/walk-in' }
      );
    } else if (user.role === 'admin') {
      navLinks.unshift({ label: 'Administration', path: '/admin/dashboard' });
    }
  }

  return (
    <header className="no-print bg-surface border-b border-line sticky top-0 z-40">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex justify-between h-16 items-center gap-4">
          <div className="flex items-center gap-8 min-w-0">
            <Link to="/" className="flex items-center gap-2.5 shrink-0">
              <CareFlowMark />
              <span className="font-semibold text-[17px] tracking-tight text-ink">
                CareFlow
              </span>
            </Link>

            <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
              {navLinks.map((link) => {
                const isActive = location.pathname === link.path;
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    className={`px-3 py-1.5 text-sm rounded-control transition-colors ${
                      isActive
                        ? 'bg-wayfinding-50 text-wayfinding-700 font-medium'
                        : 'text-ink-secondary hover:text-ink hover:bg-subtle'
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="hidden md:flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenAI}
              className="cf-btn-quiet"
            >
              Clinic guide
            </button>

            {user ? (
              <div className="flex items-center gap-2 pl-3 border-l border-line">
                <Link
                  to={getDashboardPath()}
                  className="flex items-center gap-2.5 py-1 px-2 rounded-control hover:bg-subtle transition-colors"
                >
                  <div className="w-7 h-7 rounded-full bg-wayfinding-600 text-white flex items-center justify-center font-medium text-xs">
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="hidden lg:block leading-tight">
                    <p className="text-sm font-medium text-ink truncate max-w-[140px]">
                      {user.name}
                    </p>
                    <p className="text-xs text-ink-muted capitalize">
                      {user.role}
                    </p>
                  </div>
                </Link>

                <button
                  type="button"
                  onClick={() => {
                    logout();
                    navigate('/');
                  }}
                  className="p-2 text-ink-muted hover:text-triage-emergency hover:bg-triage-emergencyBg rounded-control transition-colors"
                  aria-label="Sign out"
                  title="Sign out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 pl-3 border-l border-line">
                <Link to="/login" className="cf-btn-quiet">
                  Sign in
                </Link>
                <Link to="/patient/book" className="cf-btn-primary">
                  Book a visit
                </Link>
              </div>
            )}
          </div>

          <div className="flex md:hidden items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-ink-secondary hover:text-ink rounded-control"
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden border-t border-line bg-surface px-4 py-4 space-y-1">
          {navLinks.map((link) => {
            const isActive = location.pathname === link.path;
            return (
              <Link
                key={link.path}
                to={link.path}
                onClick={() => setMobileMenuOpen(false)}
                className={`block px-3 py-2.5 rounded-control text-sm font-medium ${
                  isActive
                    ? 'bg-wayfinding-50 text-wayfinding-700'
                    : 'text-ink-secondary hover:bg-subtle hover:text-ink'
                }`}
              >
                {link.label}
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenAI();
            }}
            className="w-full text-left px-3 py-2.5 rounded-control text-sm font-medium text-ink-secondary hover:bg-subtle"
          >
            Clinic guide
          </button>

          <div className="pt-3 mt-3 border-t border-line">
            {user ? (
              <div className="flex items-center justify-between px-3 py-2">
                <div>
                  <p className="text-sm font-medium text-ink">{user.name}</p>
                  <p className="text-xs text-ink-muted capitalize">{user.role}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setMobileMenuOpen(false);
                    navigate('/');
                  }}
                  className="text-sm font-medium text-triage-emergency hover:underline"
                >
                  Sign out
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="cf-btn-secondary w-full"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="cf-btn-primary w-full"
                >
                  Create account
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
