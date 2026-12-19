import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  Lock,
  Mail,
  Activity,
  ArrowRight,
  Shield,
  Stethoscope,
  Users,
  KeyRound,
} from 'lucide-react';

const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) return;
    setLoading(true);

    const result = await login(email, password);
    setLoading(false);

    if (result.success) {
      if (from) {
        navigate(from, { replace: true });
      } else {
        const redirects = {
          patient: '/patient/dashboard',
          doctor: '/doctor/dashboard',
          receptionist: '/receptionist/dashboard',
          admin: '/admin/dashboard',
        };
        navigate(redirects[result.user.role] || '/', { replace: true });
      }
    }
  };

  const handleQuickFill = (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8 bg-white p-8 sm:p-10 rounded-3xl shadow-xl border border-slate-200">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 bg-gradient-to-tr from-teal-700 to-teal-500 rounded-2xl mx-auto flex items-center justify-center text-white shadow-md shadow-teal-500/20">
            <Activity className="w-7 h-7" />
          </div>
          <h2 className="text-2xl font-black text-navy-900 tracking-tight">
            Sign In to CareFlow AI
          </h2>
          <p className="text-xs text-slate-500">
            Smart Appointment Booking & Priority-Based Queue Management
          </p>
        </div>

        {/* 1-Click Demo Accounts Selector */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2.5">
          <p className="text-[11px] font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
            <KeyRound className="w-3.5 h-3.5 text-teal-600" />
            <span>1-Click Hackathon Demo Logins:</span>
          </p>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              onClick={() => handleQuickFill('admin@careflow.com', 'AdminPassword123!')}
              className="px-2.5 py-1.5 bg-white hover:bg-teal-50 hover:text-teal-800 text-slate-700 rounded-lg border border-slate-200 font-semibold text-left transition flex items-center gap-1.5"
            >
              <Shield className="w-3.5 h-3.5 text-navy-800 shrink-0" />
              <span className="truncate">Admin</span>
            </button>
            <button
              type="button"
              onClick={() => handleQuickFill('receptionist@careflow.com', 'ReceptionPassword123!')}
              className="px-2.5 py-1.5 bg-white hover:bg-teal-50 hover:text-teal-800 text-slate-700 rounded-lg border border-slate-200 font-semibold text-left transition flex items-center gap-1.5"
            >
              <Users className="w-3.5 h-3.5 text-teal-600 shrink-0" />
              <span className="truncate">Receptionist</span>
            </button>
            <button
              type="button"
              onClick={() => handleQuickFill('dr.chen@careflow.com', 'DoctorPassword123!')}
              className="px-2.5 py-1.5 bg-white hover:bg-teal-50 hover:text-teal-800 text-slate-700 rounded-lg border border-slate-200 font-semibold text-left transition flex items-center gap-1.5"
            >
              <Stethoscope className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span className="truncate">Doctor (Dr. Chen)</span>
            </button>
            <button
              type="button"
              onClick={() => handleQuickFill('john.doe@example.com', 'PatientPassword123!')}
              className="px-2.5 py-1.5 bg-white hover:bg-teal-50 hover:text-teal-800 text-slate-700 rounded-lg border border-slate-200 font-semibold text-left transition flex items-center gap-1.5"
            >
              <Users className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span className="truncate">Patient (John)</span>
            </button>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@careflow.com"
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white transition"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-3 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-bold rounded-xl shadow-md shadow-teal-600/30 transition flex items-center justify-center gap-2 text-sm"
          >
            {loading ? (
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
            ) : (
              <>
                <span>Sign In</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Footer Link */}
        <div className="text-center pt-2">
          <p className="text-xs text-slate-500">
            Need a patient account?{' '}
            <Link to="/register" className="font-bold text-teal-600 hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
