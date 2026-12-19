import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../../services/api';
import toast from 'react-hot-toast';
import {
  UserPlus,
  Search,
  Stethoscope,
  Building,
  CheckCircle2,
  ArrowLeft,
  FileText,
  User,
  Phone,
  Mail,
  Printer,
  Clock,
} from 'lucide-react';

const WalkInRegisterPage = () => {
  const navigate = useNavigate();

  // Mode: 'new' or 'existing'
  const [patientMode, setPatientMode] = useState('new');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(null);

  // New patient fields
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState('prefer_not_to_say');

  // Medical selection
  const [departments, setDepartments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [selectedDeptId, setSelectedDeptId] = useState('');
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [notes, setNotes] = useState('');

  const [loading, setLoading] = useState(false);
  const [issuedTicket, setIssuedTicket] = useState(null);

  // Load departments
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
      } catch (err) {
        toast.error('Failed to load departments');
      }
    };
    fetchDepartments();
  }, []);

  // Load doctors for selected department
  useEffect(() => {
    if (!selectedDeptId) return;
    const fetchDoctors = async () => {
      try {
        const res = await api.get(`/doctors?departmentId=${selectedDeptId}`);
        if (res.data.success) {
          setDoctors(res.data.doctors);
          if (res.data.doctors.length > 0) {
            setSelectedDoctorId(res.data.doctors[0]._id);
          } else {
            setSelectedDoctorId('');
          }
        }
      } catch (err) {
        toast.error('Failed to load doctors');
      }
    };
    fetchDoctors();
  }, [selectedDeptId]);

  // Search existing patients
  const handleSearch = async (query) => {
    setSearchQuery(query);
    if (!query || query.trim().length < 2) {
      setSearchResults([]);
      return;
    }
    try {
      const res = await api.get(`/walk-ins/search-patient?query=${encodeURIComponent(query)}`);
      if (res.data.success) {
        setSearchResults(res.data.patients);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!selectedDoctorId) {
      toast.error('Please select an active doctor for this walk-in visit');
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
          toast.error('Please search and select an existing patient');
          setLoading(false);
          return;
        }
        payload.patientId = selectedPatient._id;
      } else {
        if (!name.trim()) {
          toast.error('Patient full name is required');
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
        toast.success(`Walk-in registered! Token: ${res.data.tokenNumber}`);
        setIssuedTicket(res.data);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Walk-in registration failed');
    } finally {
      setLoading(false);
    }
  };

  const selectedDoctor = doctors.find((d) => d._id === selectedDoctorId);

  // Success Ticket Receipt Screen
  if (issuedTicket) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-2xl text-center space-y-6">
          <div className="w-16 h-16 rounded-full bg-teal-100 text-teal-600 mx-auto flex items-center justify-center">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <div className="space-y-1">
            <span className="text-xs font-bold text-teal-600 uppercase tracking-wider">
              Walk-in Registered
            </span>
            <h1 className="text-2xl font-black text-navy-900">
              Queue Token Issued
            </h1>
            <p className="text-xs text-slate-500">
              Provide this token number to the patient for waiting room tracking.
            </p>
          </div>

          {/* Ticket Print Slip */}
          <div className="bg-slate-50 border-2 border-dashed border-slate-300 rounded-2xl p-6 text-center space-y-4">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">
              CareFlow Medical Center
            </span>

            <div className="text-6xl font-black text-navy-900 font-mono tracking-tight text-teal-900">
              {issuedTicket.tokenNumber}
            </div>

            <div className="text-xs text-slate-600 space-y-1 pt-2 border-t border-slate-200">
              <p>
                Patient: <strong className="text-slate-800">{issuedTicket.queueEntry?.patientId?.name || name}</strong>
              </p>
              <p>
                Doctor: <strong className="text-slate-800">{selectedDoctor?.userId?.name}</strong>
              </p>
              <p className="text-teal-700 font-bold">
                {selectedDoctor?.roomNumber || 'Room 101'}
              </p>
              <p className="text-[10px] text-slate-400">
                Issued: {new Date().toLocaleTimeString()}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={() => window.print()}
              className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition flex items-center justify-center gap-2"
            >
              <Printer className="w-4 h-4" />
              <span>Print Slip</span>
            </button>
            <button
              onClick={() => {
                setIssuedTicket(null);
                setSelectedPatient(null);
                setName('');
                setPhone('');
                setNotes('');
              }}
              className="flex-1 py-3 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl shadow-md transition"
            >
              Register Another Walk-in
            </button>
          </div>

          <Link
            to="/receptionist/dashboard"
            className="block text-xs font-bold text-teal-600 hover:underline pt-2"
          >
            Return to Reception Hub
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="space-y-1">
        <Link
          to="/receptionist/dashboard"
          className="text-xs font-bold text-teal-600 hover:underline inline-flex items-center gap-1 mb-2"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Reception Dashboard</span>
        </Link>
        <h1 className="text-2xl sm:text-3xl font-black text-navy-900">
          Walk-in Patient Registration
        </h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Register patients arriving without prior appointments and generate a synchronized queue token.
        </p>
      </div>

      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
        {/* Patient Selection Tabs */}
        <div className="flex border-b border-slate-200 pb-3 gap-3">
          <button
            type="button"
            onClick={() => setPatientMode('new')}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition ${
              patientMode === 'new'
                ? 'bg-teal-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            New Patient Arrival
          </button>
          <button
            type="button"
            onClick={() => setPatientMode('existing')}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition ${
              patientMode === 'existing'
                ? 'bg-teal-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Search Existing Record
          </button>
        </div>

        {/* Existing Patient Lookup Mode */}
        {patientMode === 'existing' ? (
          <div className="space-y-3">
            <label className="text-xs font-bold text-slate-700 uppercase">
              Lookup Registered Patient
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                placeholder="Type name, phone number, or email..."
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            {searchResults.length > 0 && (
              <div className="border border-slate-200 rounded-2xl divide-y divide-slate-100 max-h-48 overflow-y-auto bg-white shadow-sm">
                {searchResults.map((p) => {
                  const isSelected = selectedPatient?._id === p._id;
                  return (
                    <div
                      key={p._id}
                      onClick={() => setSelectedPatient(p)}
                      className={`p-3 text-xs flex items-center justify-between cursor-pointer transition ${
                        isSelected ? 'bg-teal-50 border-l-4 border-teal-600' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div>
                        <p className="font-bold text-slate-900">{p.name}</p>
                        <p className="text-[11px] text-slate-500">{p.phone || p.email}</p>
                      </div>
                      <span className="text-[10px] font-bold text-teal-700">
                        {isSelected ? 'Selected' : 'Select'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {selectedPatient && (
              <div className="p-3 bg-teal-50 border border-teal-200 rounded-xl text-xs text-teal-900 flex items-center justify-between">
                <span>Selected: <strong>{selectedPatient.name}</strong> ({selectedPatient.phone || selectedPatient.email})</span>
                <button
                  type="button"
                  onClick={() => setSelectedPatient(null)}
                  className="text-xs text-teal-700 underline font-semibold"
                >
                  Clear
                </button>
              </div>
            )}
          </div>
        ) : (
          /* New Patient Registration Mode */
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Full Name *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Patient Legal Name"
                    className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Contact Phone
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 555-010-0000"
                    className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Gender
              </label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full sm:w-1/2 px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                <option value="prefer_not_to_say">Prefer not to say</option>
                <option value="female">Female</option>
                <option value="male">Male</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>
        )}

        {/* Clinical Routing */}
        <div className="space-y-4 pt-4 border-t border-slate-100">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Department
              </label>
              <select
                value={selectedDeptId}
                onChange={(e) => setSelectedDeptId(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                {departments.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.name} ({d.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Attending Physician *
              </label>
              <select
                value={selectedDoctorId}
                onChange={(e) => setSelectedDoctorId(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                {doctors.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.userId?.name} ({d.specialization}) - {d.roomNumber}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
              Visit Complaint / Triage Note (Optional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Acute joint pain, sore throat, or routine walk-in inquiry..."
              className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
            ></textarea>
          </div>
        </div>

        {/* Submit */}
        <button
          type="button"
          disabled={loading}
          onClick={handleRegister}
          className="w-full py-3.5 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-bold text-sm rounded-xl shadow-md shadow-teal-600/30 transition flex items-center justify-center gap-2"
        >
          {loading ? (
            <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
          ) : (
            <>
              <UserPlus className="w-4 h-4" />
              <span>Issue Walk-in Queue Token</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default WalkInRegisterPage;
