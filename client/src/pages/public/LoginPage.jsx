import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const demoAccounts = [
  { label: 'Patient (John)', email: 'john.doe@example.com', password: 'PatientPassword123!' },
  { label: 'Reception desk', email: 'receptionist@careflow.com', password: 'ReceptionPassword123!' },
  { label: 'Doctor (Dr. Chen)', email: 'dr.chen@careflow.com', password: 'DoctorPassword123!' },
  { label: 'Administrator', email: 'admin@careflow.com', password: 'AdminPassword123!' },
];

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

  return (
    <div className="max-w-md mx-auto px-4 sm:px-6 py-14 sm:py-20">
      <div className="cf-panel p-7 sm:p-9 space-y-7">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-semibold text-ink tracking-[-0.02em]">
            Sign in to CareFlow
          </h1>
          <p className="text-sm text-ink-secondary">
            Access your appointments, live queue ticket, or staff workspace.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="cf-label">
              Email address
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="cf-input"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="cf-label">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="cf-input"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="cf-btn-primary w-full py-2.5 mt-1"
          >
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <div className="pt-5 border-t border-line space-y-3">
          <p className="text-xs font-medium text-ink-muted">
            Demo accounts (click to fill)
          </p>
          <div className="grid grid-cols-2 gap-2">
            {demoAccounts.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => {
                  setEmail(acc.email);
                  setPassword(acc.password);
                }}
                className="px-3 py-2 bg-canvas hover:bg-wayfinding-50 hover:border-wayfinding-200 text-ink text-xs font-medium rounded-control border border-line text-left transition-colors truncate"
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>

        <p className="text-sm text-ink-secondary pt-1">
          New patient?{' '}
          <Link to="/register" className="font-medium text-wayfinding-600 hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
