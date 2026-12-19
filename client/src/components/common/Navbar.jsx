import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  Activity,
  Calendar,
  Clock,
  Sparkles,
  LogOut,
  User,
  Shield,
  Stethoscope,
  ClipboardList,
  Menu,
  X,
  Tv,
} from 'lucide-react';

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
    { label: 'Home', path: '/' },
    { label: 'Public Queue Board', path: '/public-queue', icon: Tv },
  ];

  if (user) {
    if (user.role === 'patient') {
      navLinks.push(
        { label: 'Dashboard', path: '/patient/dashboard' },
        { label: 'Book Appointment', path: '/patient/book' },
        { label: 'My Appointments', path: '/patient/appointments' },
        { label: 'Live Queue Tracker', path: '/patient/queue' }
      );
    } else if (user.role === 'doctor') {
      navLinks.push(
        { label: 'Doctor Station', path: '/doctor/dashboard', icon: Stethoscope }
      );
    } else if (user.role === 'receptionist') {
      navLinks.push(
        { label: 'Reception Dashboard', path: '/receptionist/dashboard' },
        { label: 'Register Walk-in', path: '/receptionist/walk-in' }
      );
    } else if (user.role === 'admin') {
      navLinks.push(
        { label: 'Admin Console', path: '/admin/dashboard', icon: Shield }
      );
    }
  }

  return (
    <nav className="bg-white/95 backdrop-blur-md sticky top-0 z-40 border-b border-slate-200 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          {/* Brand */}
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-teal-700 to-teal-500 flex items-center justify-center text-white shadow-md shadow-teal-500/20 group-hover:scale-105 transition-transform">
              <Activity className="w-6 h-6" />
            </div>
            <div className="flex flex-col">
              <span className="font-extrabold text-lg sm:text-xl tracking-tight text-navy-900 flex items-center gap-1.5">
                CareFlow <span className="text-teal-600">AI</span>
              </span>
              <span className="text-[10px] text-slate-500 -mt-1 font-medium tracking-wide">
                Smart Queue & Appointments
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => {
              const isActive = location.pathname === link.path;
              const Icon = link.icon;
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`px-3 py-1.5 text-sm font-medium rounded-lg transition flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-teal-50 text-teal-700 font-semibold'
                      : 'text-slate-600 hover:text-navy-900 hover:bg-slate-100'
                  }`}
                >
                  {Icon && <Icon className="w-4 h-4 text-teal-600" />}
                  {link.label}
                </Link>
              );
            })}
          </div>

          {/* Right Action Area */}
          <div className="hidden md:flex items-center gap-3">
            {/* AI Assistant Button */}
            <button
              onClick={onOpenAI}
              className="inline-flex items-center gap-2 px-3 py-1.5 bg-gradient-to-r from-teal-50 to-emerald-50 hover:from-teal-100 hover:to-emerald-100 text-teal-800 text-xs font-semibold rounded-lg border border-teal-200 transition shadow-xs"
              title="Open Vertex AI Healthcare Assistant"
            >
              <Sparkles className="w-4 h-4 text-teal-600" />
              <span>Ask AI Guide</span>
            </button>

            {user ? (
              <div className="flex items-center gap-3 pl-2 border-l border-slate-200">
                <Link
                  to={getDashboardPath()}
                  className="flex items-center gap-2 py-1 px-2 rounded-lg hover:bg-slate-100 transition text-left"
                >
                  <div className="w-8 h-8 rounded-full bg-navy-800 text-white flex items-center justify-center font-bold text-xs uppercase shadow-xs">
                    {user.name.charAt(0)}
                  </div>
                  <div className="hidden lg:block leading-tight">
                    <p className="text-xs font-bold text-slate-800 truncate max-w-[120px]">
                      {user.name}
                    </p>
                    <span className="text-[10px] uppercase font-semibold text-teal-600 tracking-wider">
                      {user.role}
                    </span>
                  </div>
                </Link>

                <button
                  onClick={() => {
                    logout();
                    navigate('/');
                  }}
                  className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                  title="Log Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-4 py-2 text-sm font-semibold text-slate-700 hover:text-navy-900 rounded-lg transition"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg shadow-sm shadow-teal-600/30 transition"
                >
                  Register
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="flex md:hidden items-center gap-2">
            <button
              onClick={onOpenAI}
              className="p-2 text-teal-700 bg-teal-50 rounded-lg border border-teal-200"
              title="Open AI Guide"
            >
              <Sparkles className="w-4 h-4" />
            </button>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-slate-600 hover:text-navy-900"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 pt-3 pb-6 space-y-2 shadow-lg">
          {navLinks.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-lg text-base font-medium text-slate-700 hover:bg-slate-100 hover:text-navy-900"
            >
              {link.label}
            </Link>
          ))}

          <div className="pt-4 border-t border-slate-100 flex flex-col gap-2">
            {user ? (
              <div className="space-y-2">
                <div className="px-3 py-2 bg-slate-50 rounded-lg flex items-center justify-between">
                  <div>
                    <p className="font-bold text-sm text-slate-800">{user.name}</p>
                    <p className="text-xs text-teal-600 uppercase font-semibold">{user.role}</p>
                  </div>
                  <button
                    onClick={() => {
                      logout();
                      setMobileMenuOpen(false);
                      navigate('/');
                    }}
                    className="text-xs text-red-600 font-semibold px-2 py-1 rounded bg-red-50"
                  >
                    Log Out
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 pt-2">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-center py-2 text-sm font-semibold text-slate-700 bg-slate-100 rounded-lg"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-center py-2 text-sm font-semibold text-white bg-teal-600 rounded-lg"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
