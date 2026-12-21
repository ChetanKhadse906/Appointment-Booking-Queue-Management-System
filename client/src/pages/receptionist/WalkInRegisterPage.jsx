import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { ArrowLeft, Printer, Search } from 'lucide-react';

const WalkInRegisterPage = () => {
  const [patientMode, setPatientMode] = useState('new');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(null);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState('prefer_not_to_say');

  const [departments, setDepartments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [selectedDeptId, setSelectedDeptId] = useState('');
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [notes, setNotes] = useState('');

  const [loading, setLoading] = useState(false);
  const [issuedTicket, setIssuedTicket] = useState(null);

  useEffect(() => {
    const fetchDepartments = async () => {
      try {
        const res = await api.get('/departments');
        if (res.data.success) {
          setDepartments(res.data.departments);
          if (res.data.departments.length > 0) {
            setSelectedDeptId(res.data.departments[0]._id);
          }
        }
      } catch {
        toast.error('Could not load departments.');
      }
    };
    fetchDepartments();
  }, []);

  useEffect(() => {
    if (!selectedDeptId) return;
    const fetchDoctors = async () => {
      try {
        const res = await api.get(`/doctors?departmentId=${selectedDeptId}`);
        if (res.data.success) {
          setDoctors(res.data.doctors);
          setSelectedDoctorId(res.data.doctors[0]?._id || '');
        }
      } catch {
        toast.error('Could not load doctors.');
      }
    };
    fetchDoctors();
  }, [selectedDeptId]);

  const handleSearch = async (query) => {
    setSearchQuery(query);
    if (!query || query.trim().length < 2) {
      setSearchResults([]);
      return;
    }
    try {
      const res = await api.get(`/walk-ins/search-patient?query=${encodeURIComponent(query)}`);
      if (res.data.success) setSearchResults(res.data.patients);
    } catch (e) {
      console.error(e);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!selectedDoctorId) {
      toast.error('Select a doctor for this walk-in visit.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        doctorId: selectedDoctorId,
        departmentId: selectedDeptId,
        notes,
      };

      if (patientMode === 'existing') {
        if (!selectedPatient) {
          toast.error('Select a patient from the search results.');
          setLoading(false);
          return;
        }
        payload.patientId = selectedPatient._id;
      } else {
        if (!name.trim()) {
          toast.error('Enter the patient’s full name.');
          setLoading(false);
          return;
        }
        payload.newPatient = {
          name: name.trim(),
          phone: phone.trim(),
          gender,
        };
      }

      const res = await api.post('/walk-ins', payload);
      if (res.data.success) {
        toast.success(`Walk-in registered. Token ${res.data.tokenNumber} issued.`);
        setIssuedTicket(res.data);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Walk-in registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const selectedDoctor = doctors.find((d) => d._id === selectedDoctorId);

  if (issuedTicket) {
    return (
      <div className="max-w-md mx-auto px-4 sm:px-6 py-16">
        <div className="bg-surface border border-line-strong rounded-ticket p-8 space-y-6 text-center">
          <div className="space-y-1">
            <h1 className="text-xl font-semibold text-ink">Queue ticket issued</h1>
            <p className="text-sm text-ink-secondary">
              Hand this slip or share the token number with the patient.
            </p>
          </div>

          <div className="bg-canvas border border-dashed border-line-strong rounded-panel p-6 space-y-4">
            <p className="text-xs text-ink-muted">CareFlow Medical Center</p>
            <p className="text-[4rem] font-semibold leading-none tracking-[-0.03em] text-ink num-tabular">
              {issuedTicket.tokenNumber}
            </p>
            <div className="ticket-divider" />
            <dl className="text-sm space-y-1.5 text-left">
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Patient</dt>
                <dd className="font-medium text-ink text-right">
                  {issuedTicket.queueEntry?.patientId?.name || name}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Doctor</dt>
                <dd className="font-medium text-ink text-right">
                  {selectedDoctor?.userId?.name}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Room</dt>
                <dd className="font-medium text-wayfinding-700 text-right">
                  {selectedDoctor?.roomNumber || 'Room unassigned'}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Issued</dt>
                <dd className="text-ink-secondary num-tabular text-right">
                  {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </dd>
              </div>
            </dl>
          </div>

          <div className="no-print flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={() => window.print()}
              className="cf-btn-secondary flex-1"
            >
              <Printer className="w-4 h-4" />
              Print slip
            </button>
            <button
              type="button"
              onClick={() => {
                setIssuedTicket(null);
                setSelectedPatient(null);
                setName('');
                setPhone('');
                setNotes('');
              }}
              className="cf-btn-primary flex-1"
            >
              Register another
            </button>
          </div>

          <Link
            to="/receptionist/dashboard"
            className="no-print inline-block text-sm font-medium text-wayfinding-600 hover:underline"
          >
            Back to front desk
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="space-y-2 border-b border-line pb-6">
        <Link
          to="/receptionist/dashboard"
          className="inline-flex items-center gap-1.5 text-sm text-ink-secondary hover:text-ink transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to front desk
        </Link>
        <h1 className="text-2xl sm:text-3xl font-semibold text-ink tracking-[-0.02em]">
          Register a walk-in patient
        </h1>
        <p className="text-sm text-ink-secondary">
          Add an arriving patient without a booking and issue a queue token.
        </p>
      </div>

      <form onSubmit={handleRegister} className="cf-panel p-6 sm:p-8 space-y-6">
        {/* Underline tabs */}
        <div className="flex gap-6 border-b border-line">
          <button
            type="button"
            onClick={() => setPatientMode('new')}
            className={`pb-3 text-sm font-medium border-b-2 -mb-px transition-colors ${
              patientMode === 'new'
                ? 'border-wayfinding-600 text-ink'
                : 'border-transparent text-ink-muted hover:text-ink'
            }`}
          >
            New patient
          </button>
          <button
            type="button"
            onClick={() => setPatientMode('existing')}
            className={`pb-3 text-sm font-medium border-b-2 -mb-px transition-colors ${
              patientMode === 'existing'
                ? 'border-wayfinding-600 text-ink'
                : 'border-transparent text-ink-muted hover:text-ink'
            }`}
          >
            Existing record
          </button>
        </div>

        {patientMode === 'existing' ? (
          <div className="space-y-3">
            <label htmlFor="patient-lookup" className="cf-label">
              Find registered patient
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="patient-lookup"
                type="text"
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                placeholder="Type name, phone, or email"
                className="cf-input pl-9"
              />
            </div>

            {searchResults.length > 0 && (
              <div className="border border-line rounded-panel divide-y divide-line max-h-48 overflow-y-auto bg-surface">
                {searchResults.map((p) => {
                  const isSelected = selectedPatient?._id === p._id;
                  return (
                    <button
                      key={p._id}
                      type="button"
                      onClick={() => setSelectedPatient(p)}
                      className={`w-full px-4 py-3 text-sm flex items-center justify-between text-left transition-colors ${
                        isSelected ? 'bg-wayfinding-50' : 'hover:bg-canvas'
                      }`}
                    >
                      <div>
                        <p className="font-medium text-ink">{p.name}</p>
                        <p className="text-xs text-ink-muted">{p.phone || p.email}</p>
                      </div>
                      <span className="text-xs font-medium text-wayfinding-700">
                        {isSelected ? 'Selected' : 'Select'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {selectedPatient && (
              <div className="px-4 py-3 bg-wayfinding-50 border border-wayfinding-200 rounded-control text-sm flex items-center justify-between gap-4">
                <span className="text-ink">
                  Selected: <strong>{selectedPatient.name}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedPatient(null)}
                  className="text-xs font-medium text-wayfinding-700 hover:underline"
                >
                  Clear
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="walkin-name" className="cf-label">
                  Full name
                </label>
                <input
                  id="walkin-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Patient’s full name"
                  className="cf-input"
                />
              </div>

              <div>
                <label htmlFor="walkin-phone" className="cf-label">
                  Phone number (optional)
                </label>
                <input
                  id="walkin-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 555-010-0000"
                  className="cf-input"
                />
              </div>
            </div>

            <div className="sm:w-1/2">
              <label htmlFor="walkin-gender" className="cf-label">
                Gender
              </label>
              <select
                id="walkin-gender"
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="cf-input"
              >
                <option value="prefer_not_to_say">Prefer not to say</option>
                <option value="female">Female</option>
                <option value="male">Male</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>
        )}

        <div className="space-y-4 pt-6 border-t border-line">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="walkin-dept" className="cf-label">
                Department
              </label>
              <select
                id="walkin-dept"
                value={selectedDeptId}
                onChange={(e) => setSelectedDeptId(e.target.value)}
                className="cf-input"
              >
                {departments.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="walkin-doctor" className="cf-label">
                Doctor
              </label>
              <select
                id="walkin-doctor"
                value={selectedDoctorId}
                onChange={(e) => setSelectedDoctorId(e.target.value)}
                className="cf-input"
              >
                {doctors.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.userId?.name} ({d.roomNumber})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="walkin-notes" className="cf-label">
              Arrival note (optional)
            </label>
            <textarea
              id="walkin-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Brief reason for visit or intake note"
              className="cf-input"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="cf-btn-primary w-full py-3"
        >
          {loading ? 'Issuing token...' : 'Issue walk-in token'}
        </button>
      </form>
    </div>
  );
};

export default WalkInRegisterPage;
