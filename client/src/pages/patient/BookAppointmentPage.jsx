import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../../services/api';
import toast from 'react-hot-toast';
import {
  Calendar,
  Clock,
  User,
  Stethoscope,
  Building,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  DollarSign,
  FileText,
} from 'lucide-react';

const BookAppointmentPage = () => {
  const navigate = useNavigate();

  // State
  const [departments, setDepartments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [selectedDeptId, setSelectedDeptId] = useState('');
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [selectedDate, setSelectedDate] = useState(() => {
    return new Date().toISOString().slice(0, 10);
  });
  const [slotData, setSlotData] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [notes, setNotes] = useState('');
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  // 1. Fetch departments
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
        toast.error('Failed to load medical departments');
      }
    };
    fetchDepartments();
  }, []);

  // 2. Fetch doctors for selected department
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
            setSlotData(null);
          }
        }
      } catch (err) {
        toast.error('Failed to load doctors');
      }
    };
    fetchDoctors();
  }, [selectedDeptId]);

  // 3. Fetch real available slots whenever doctor or date changes
  useEffect(() => {
    if (!selectedDoctorId || !selectedDate) return;

    const fetchSlots = async () => {
      setLoadingSlots(true);
      setSelectedSlot(null);
      try {
        const res = await api.get(`/doctors/${selectedDoctorId}/slots?date=${selectedDate}`);
        if (res.data.success) {
          setSlotData(res.data);
        }
      } catch (err) {
        setSlotData(null);
        toast.error(err.response?.data?.message || 'Failed to calculate available slots');
      } finally {
        setLoadingSlots(false);
      }
    };

    fetchSlots();
  }, [selectedDoctorId, selectedDate]);

  // 4. Confirm Booking
  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    if (!selectedDoctorId || !selectedDate || !selectedSlot) {
      toast.error('Please select an available appointment slot');
      return;
    }

    setBookingLoading(true);
    try {
      const res = await api.post('/appointments', {
        doctorId: selectedDoctorId,
        appointmentDate: selectedDate,
        startTime: selectedSlot.startTime,
        notes,
      });

      if (res.data.success) {
        setConfirmedBooking(res.data.appointment);
        toast.success('Appointment booked successfully!');
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Booking failed. Slot may no longer be available.';
      toast.error(msg);
      // Refresh slots on collision
      if (err.response?.status === 409) {
        const refresh = await api.get(`/doctors/${selectedDoctorId}/slots?date=${selectedDate}`);
        if (refresh.data.success) setSlotData(refresh.data);
      }
    } finally {
      setBookingLoading(false);
    }
  };

  const selectedDoctor = doctors.find((d) => d._id === selectedDoctorId);

  // Success Confirmation Screen
  if (confirmedBooking) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <div className="bg-white rounded-3xl p-8 sm:p-10 border border-slate-200 shadow-xl text-center space-y-6">
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <div className="space-y-2">
            <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider">
              Booking Confirmed
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-navy-900">
              Appointment Scheduled!
            </h1>
            <p className="text-xs text-slate-500">
              Your consultation has been securely recorded in MongoDB Atlas.
            </p>
          </div>

          {/* Reference Card */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 text-left space-y-3">
            <div className="flex justify-between items-center pb-3 border-b border-slate-200">
              <span className="text-xs text-slate-500 uppercase font-semibold">Booking Reference</span>
              <span className="font-mono text-sm font-black text-teal-700 bg-teal-50 px-2.5 py-1 rounded-lg border border-teal-200">
                {confirmedBooking.bookingReference}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <p className="text-slate-400 font-medium">Physician</p>
                <p className="font-bold text-slate-800 mt-0.5">
                  {confirmedBooking.doctorId?.userId?.name || selectedDoctor?.userId?.name}
                </p>
              </div>
              <div>
                <p className="text-slate-400 font-medium">Specialty</p>
                <p className="font-bold text-slate-800 mt-0.5">
                  {selectedDoctor?.specialization}
                </p>
              </div>
              <div>
                <p className="text-slate-400 font-medium">Date</p>
                <p className="font-bold text-slate-800 mt-0.5">
                  {confirmedBooking.appointmentDate}
                </p>
              </div>
              <div>
                <p className="text-slate-400 font-medium">Time Window</p>
                <p className="font-bold text-slate-800 mt-0.5">
                  {confirmedBooking.startTime} - {confirmedBooking.endTime}
                </p>
              </div>
              <div>
                <p className="text-slate-400 font-medium">Suite Room</p>
                <p className="font-bold text-teal-700 mt-0.5">
                  {selectedDoctor?.roomNumber || 'Room 101'}
                </p>
              </div>
              <div>
                <p className="text-slate-400 font-medium">Status</p>
                <p className="font-bold text-emerald-600 mt-0.5 uppercase">
                  {confirmedBooking.status}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link
              to="/patient/appointments"
              className="flex-1 py-3 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl shadow-md transition"
            >
              View My Appointments
            </Link>
            <Link
              to="/patient/dashboard"
              className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition"
            >
              Go to Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="space-y-1">
        <Link
          to="/patient/dashboard"
          className="text-xs font-bold text-teal-600 hover:underline inline-flex items-center gap-1 mb-2"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Dashboard</span>
        </Link>
        <h1 className="text-2xl sm:text-3xl font-black text-navy-900">
          Book an Appointment
        </h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Select department, choose your preferred physician, and pick genuinely available slots in real time.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Flow Inputs (2 Cols) */}
        <div className="lg:col-span-2 space-y-6">
          {/* 1. Department Selection */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-3">
            <label className="text-xs font-bold text-slate-700 uppercase flex items-center gap-2">
              <Building className="w-4 h-4 text-teal-600" />
              <span>Step 1: Select Medical Department</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {departments.map((dept) => {
                const isSelected = selectedDeptId === dept._id;
                return (
                  <button
                    key={dept._id}
                    type="button"
                    onClick={() => setSelectedDeptId(dept._id)}
                    className={`p-3 rounded-2xl text-left border transition ${
                      isSelected
                        ? 'bg-teal-50 border-teal-600 text-teal-900 shadow-xs'
                        : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                    }`}
                  >
                    <span className="text-[10px] uppercase font-bold text-teal-600 block">
                      {dept.code}
                    </span>
                    <span className="text-xs font-bold truncate block">{dept.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Doctor Selection */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-3">
            <label className="text-xs font-bold text-slate-700 uppercase flex items-center gap-2">
              <Stethoscope className="w-4 h-4 text-teal-600" />
              <span>Step 2: Choose Doctor</span>
            </label>
            {doctors.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {doctors.map((doc) => {
                  const isSelected = selectedDoctorId === doc._id;
                  return (
                    <button
                      key={doc._id}
                      type="button"
                      onClick={() => setSelectedDoctorId(doc._id)}
                      className={`p-4 rounded-2xl text-left border transition flex items-start gap-3 ${
                        isSelected
                          ? 'bg-teal-50 border-teal-600 text-teal-900 shadow-xs'
                          : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                      }`}
                    >
                      <div className="w-10 h-10 rounded-xl bg-navy-800 text-white flex items-center justify-center font-bold text-sm shrink-0">
                        {doc.userId?.name?.charAt(0) || 'D'}
                      </div>
                      <div className="space-y-0.5 flex-1 min-w-0">
                        <p className="font-bold text-xs truncate">{doc.userId?.name}</p>
                        <p className="text-[11px] text-teal-700 truncate">{doc.specialization}</p>
                        <p className="text-[10px] text-slate-500">{doc.roomNumber}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-400 py-3">No active doctors found in this department.</p>
            )}
          </div>

          {/* 3. Date Selection & Available Slots */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <label className="text-xs font-bold text-slate-700 uppercase flex items-center gap-2">
                <Calendar className="w-4 h-4 text-teal-600" />
                <span>Step 3: Select Date & Available Slots</span>
              </label>
              <input
                type="date"
                value={selectedDate}
                min={new Date().toISOString().slice(0, 10)}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            {loadingSlots ? (
              <div className="py-8 flex justify-center">
                <div className="w-8 h-8 border-3 border-teal-600 border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : slotData?.slots?.length > 0 ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Available times for {selectedDate}:</span>
                  <span className="font-bold text-teal-700">
                    {slotData.availableSlotsCount} of {slotData.totalSlots} Slots Free
                  </span>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                  {slotData.slots.map((slot, i) => {
                    const isSelected = selectedSlot?.startTime === slot.startTime;
                    return (
                      <button
                        key={i}
                        type="button"
                        disabled={!slot.isAvailable}
                        onClick={() => setSelectedSlot(slot)}
                        className={`py-2 px-1 text-center rounded-xl text-xs font-bold transition border ${
                          !slot.isAvailable
                            ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed line-through'
                            : isSelected
                            ? 'bg-teal-600 text-white border-teal-600 shadow-md scale-105'
                            : 'bg-white hover:bg-teal-50 text-slate-800 border-slate-200 hover:border-teal-400'
                        }`}
                      >
                        {slot.startTime}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-800">
                Doctor is not scheduled on this day or no slots are configured. Please select another date.
              </div>
            )}
          </div>

          {/* 4. Notes & Chief Complaint */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-2">
            <label className="text-xs font-bold text-slate-700 uppercase flex items-center gap-2">
              <FileText className="w-4 h-4 text-teal-600" />
              <span>Step 4: Visit Reason / Chief Complaint (Optional)</span>
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Follow-up on seasonal cough, prescription renewal, or general checkup..."
              className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white transition"
            ></textarea>
          </div>
        </div>

        {/* Right Column: Booking Summary & Confirmation Card (1 Col) */}
        <div>
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-lg sticky top-24 space-y-6">
            <h3 className="font-bold text-base text-navy-900 border-b border-slate-100 pb-3">
              Appointment Summary
            </h3>

            <div className="space-y-4 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Department</span>
                <span className="font-bold text-slate-800">
                  {departments.find((d) => d._id === selectedDeptId)?.name || 'Not Selected'}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-slate-500">Physician</span>
                <span className="font-bold text-slate-800">
                  {selectedDoctor?.userId?.name || 'Not Selected'}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-slate-500">Date</span>
                <span className="font-bold text-slate-800">{selectedDate}</span>
              </div>

              <div className="flex justify-between">
                <span className="text-slate-500">Selected Time</span>
                <span className="font-bold text-teal-700">
                  {selectedSlot ? `${selectedSlot.startTime} - ${selectedSlot.endTime}` : 'Select a slot'}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-slate-500">Suite</span>
                <span className="font-bold text-slate-800">{selectedDoctor?.roomNumber || 'Room 101'}</span>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-between items-center text-sm">
                <span className="font-bold text-slate-700">Consultation Fee</span>
                <span className="font-black text-navy-900">
                  ${selectedDoctor?.consultationFee || 50}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleConfirmBooking}
              disabled={bookingLoading || !selectedSlot}
              className="w-full py-3.5 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-bold text-sm rounded-xl shadow-md shadow-teal-600/30 transition flex items-center justify-center gap-2"
            >
              {bookingLoading ? (
                <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              ) : (
                <>
                  <span>Confirm Appointment</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <p className="text-[11px] text-slate-400 text-center leading-relaxed">
              Upon booking, your slot is guaranteed with automated collision prevention in MongoDB Atlas.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookAppointmentPage;
