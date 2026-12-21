import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const RegisterPage = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    dob: '',
    gender: 'prefer_not_to_say',
    bloodGroup: 'Unknown',
    emergencyName: '',
    emergencyPhone: '',
  });
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    const payload = {
      name: formData.name,
      email: formData.email,
      password: formData.password,
      phone: formData.phone,
      dob: formData.dob || undefined,
      gender: formData.gender,
      bloodGroup: formData.bloodGroup,
      emergencyContact: {
        name: formData.emergencyName,
        phone: formData.emergencyPhone,
      },
    };

    const result = await register(payload);
    setLoading(false);

    if (result.success) {
      navigate('/patient/dashboard');
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
      <div className="cf-panel p-7 sm:p-9 space-y-6">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-semibold text-ink tracking-[-0.02em]">
            Create a patient account
          </h1>
          <p className="text-sm text-ink-secondary">
            Register once to book visits online, check in on arrival, and track your queue.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-name" className="cf-label">
                Full name
              </label>
              <input
                id="reg-name"
                type="text"
                name="name"
                required
                value={formData.name}
                onChange={handleChange}
                placeholder="Jane Doe"
                className="cf-input"
              />
            </div>

            <div>
              <label htmlFor="reg-email" className="cf-label">
                Email address
              </label>
              <input
                id="reg-email"
                type="email"
                name="email"
                required
                value={formData.email}
                onChange={handleChange}
                placeholder="jane@example.com"
                className="cf-input"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-password" className="cf-label">
                Password
              </label>
              <input
                id="reg-password"
                type="password"
                name="password"
                required
                minLength={6}
                value={formData.password}
                onChange={handleChange}
                placeholder="At least 6 characters"
                className="cf-input"
              />
            </div>

            <div>
              <label htmlFor="reg-phone" className="cf-label">
                Phone number (optional)
              </label>
              <input
                id="reg-phone"
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="+1 555-010-0000"
                className="cf-input"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-line">
            <div>
              <label htmlFor="reg-dob" className="cf-label">
                Date of birth
              </label>
              <input
                id="reg-dob"
                type="date"
                name="dob"
                value={formData.dob}
                onChange={handleChange}
                className="cf-input"
              />
            </div>

            <div>
              <label htmlFor="reg-gender" className="cf-label">
                Gender
              </label>
              <select
                id="reg-gender"
                name="gender"
                value={formData.gender}
                onChange={handleChange}
                className="cf-input"
              >
                <option value="prefer_not_to_say">Prefer not to say</option>
                <option value="female">Female</option>
                <option value="male">Male</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label htmlFor="reg-blood" className="cf-label">
                Blood group
              </label>
              <select
                id="reg-blood"
                name="bloodGroup"
                value={formData.bloodGroup}
                onChange={handleChange}
                className="cf-input"
              >
                <option value="Unknown">Unknown</option>
                <option value="A+">A+</option>
                <option value="A-">A-</option>
                <option value="B+">B+</option>
                <option value="B-">B-</option>
                <option value="O+">O+</option>
                <option value="O-">O-</option>
                <option value="AB+">AB+</option>
                <option value="AB-">AB-</option>
              </select>
            </div>
          </div>

          <div className="pt-2 border-t border-line space-y-2">
            <p className="text-sm font-medium text-ink-secondary">
              Emergency contact (optional)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                name="emergencyName"
                value={formData.emergencyName}
                onChange={handleChange}
                placeholder="Contact name"
                className="cf-input"
              />
              <input
                type="tel"
                name="emergencyPhone"
                value={formData.emergencyPhone}
                onChange={handleChange}
                placeholder="Contact phone"
                className="cf-input"
              />
            </div>
          </div>

          <p className="text-xs text-ink-muted leading-relaxed">
            Self-registration creates a patient account only. Staff accounts are created by a clinic administrator.
          </p>

          <button
            type="submit"
            disabled={loading}
            className="cf-btn-primary w-full py-2.5"
          >
            {loading ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <p className="text-sm text-ink-secondary">
          Already registered?{' '}
          <Link to="/login" className="font-medium text-wayfinding-600 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
};

export default RegisterPage;
