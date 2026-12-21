import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { CheckCircle2, ArrowLeft } from 'lucide-react';

const BookAppointmentPage = () => {
  const [departments, setDepartments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [selectedDeptId, setSelectedDeptId] = useState('');
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [selectedDate, setSelectedDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [slotData, setSlotData] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [notes, setNotes] = useState('');
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState(null);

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
        toast.error('Could not load departments. Refresh the page to try again.');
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
          if (res.data.doctors.length > 0) {
            setSelectedDoctorId(res.data.doctors[0]._id);
          } else {
            setSelectedDoctorId('');
            setSlotData(null);
          }
        }
      } catch {
        toast.error('Could not load doctors for this department.');
      }
    };
    fetchDoctors();
  }, [selectedDeptId]);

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
        toast.error(err.response?.data?.message || 'Could not load open time slots.');
      } finally {
        setLoadingSlots(false);
      }
    };
    fetchSlots();
  }, [selectedDoctorId, selectedDate]);

  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    if (!selectedDoctorId || !selectedDate || !selectedSlot) {
      toast.error('Choose an available time slot before confirming.');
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
        toast.success('Visit confirmed.');
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'That slot is no longer available. Pick another time.';
      toast.error(msg);
      if (err.response?.status === 409) {
        const refresh = await api.get(`/doctors/${selectedDoctorId}/slots?date=${selectedDate}`);
        if (refresh.data.success) setSlotData(refresh.data);
      }
    } finally {
      setBookingLoading(false);
    }
  };

  const selectedDoctor = doctors.find((d) => d._id === selectedDoctorId);
  const selectedDept = departments.find((d) => d._id === selectedDeptId);

  if (confirmedBooking) {
    return (
      <div className="max-w-lg mx-auto px-4 sm:px-6 py-16">
        <div className="bg-surface border border-line-strong rounded-ticket p-7 sm:p-9 space-y-6">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 text-clear shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h1 className="text-2xl font-semibold text-ink tracking-[-0.02em]">
                Appointment confirmed
              </h1>
              <p className="text-sm text-ink-secondary">
                Save your booking reference and check in when you arrive at the clinic.
              </p>
            </div>
          </div>

          <div className="bg-canvas border border-line rounded-panel p-5 space-y-4">
            <div className="flex items-baseline justify-between gap-4">
              <span className="text-xs text-ink-muted">Booking reference</span>
              <span className="text-base font-semibold text-wayfinding-700 num-tabular">
                {confirmedBooking.bookingReference}
              </span>
            </div>

            <div className="ticket-divider" />

            <dl className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-xs text-ink-muted">Doctor</dt>
                <dd className="font-medium text-ink mt-0.5">
                  {confirmedBooking.doctorId?.userId?.name || selectedDoctor?.userId?.name}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Specialty</dt>
                <dd className="font-medium text-ink mt-0.5">
                  {selectedDoctor?.specialization}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Date</dt>
                <dd className="font-medium text-ink num-tabular mt-0.5">
                  {confirmedBooking.appointmentDate}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Time</dt>
                <dd className="font-medium text-ink num-tabular mt-0.5">
                  {confirmedBooking.startTime} to {confirmedBooking.endTime}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Room</dt>
                <dd className="font-medium text-ink mt-0.5">
                  {selectedDoctor?.roomNumber || 'Room unassigned'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Status</dt>
                <dd className="font-medium text-clear capitalize mt-0.5">
                  {confirmedBooking.status}
                </dd>
              </div>
            </dl>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <Link to="/patient/appointments" className="cf-btn-primary flex-1">
              View appointments
            </Link>
            <Link to="/patient/dashboard" className="cf-btn-secondary flex-1">
              Go to overview
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="space-y-2 border-b border-line pb-6">
        <Link
          to="/patient/dashboard"
          className="inline-flex items-center gap-1.5 text-sm text-ink-secondary hover:text-ink transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to overview
        </Link>
        <h1 className="text-2xl sm:text-3xl font-semibold text-ink tracking-[-0.02em]">
          Book a visit
        </h1>
        <p className="text-sm text-ink-secondary">
          Pick a department, doctor, and open time slot. Slots update immediately if another patient books first.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-8">
          {/* Step 1: Department */}
          <section className="space-y-3">
            <h2 className="text-base font-semibold text-ink">
              1. Choose a department
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {departments.map((dept) => {
                const isSelected = selectedDeptId === dept._id;
                return (
                  <button
                    key={dept._id}
                    type="button"
                    onClick={() => setSelectedDeptId(dept._id)}
                    className={`p-3.5 rounded-panel text-left border transition-colors ${
                      isSelected
                        ? 'bg-wayfinding-50 border-wayfinding-600 text-wayfinding-800'
                        : 'bg-surface hover:bg-subtle border-line text-ink'
                    }`}
                  >
                    <span className="text-sm font-semibold block truncate">{dept.name}</span>
                    <span className="text-xs text-ink-muted block mt-0.5">{dept.floor}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Step 2: Doctor */}
          <section className="space-y-3 pt-6 border-t border-line">
            <h2 className="text-base font-semibold text-ink">
              2. Choose a doctor
            </h2>
            {doctors.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {doctors.map((doc) => {
                  const isSelected = selectedDoctorId === doc._id;
                  return (
                    <button
                      key={doc._id}
                      type="button"
                      onClick={() => setSelectedDoctorId(doc._id)}
                      className={`p-4 rounded-panel text-left border transition-colors flex items-center gap-3.5 ${
                        isSelected
                          ? 'bg-wayfinding-50 border-wayfinding-600'
                          : 'bg-surface hover:bg-subtle border-line'
                      }`}
                    >
                      <div className="w-10 h-10 rounded-full bg-ink text-white flex items-center justify-center font-medium text-sm shrink-0">
                        {doc.userId?.name?.charAt(0) || 'D'}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-ink truncate">{doc.userId?.name}</p>
                        <p className="text-xs text-ink-secondary truncate">{doc.specialization}</p>
                        <p className="text-xs text-ink-muted mt-0.5">{doc.roomNumber}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-ink-muted py-2">
                No doctors are currently available in this department.
              </p>
            )}
          </section>

          {/* Step 3: Date & Slots */}
          <section className="space-y-4 pt-6 border-t border-line">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-ink">
                3. Pick a date and time
              </h2>
              <input
                type="date"
                aria-label="Appointment date"
                value={selectedDate}
                min={new Date().toISOString().slice(0, 10)}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="cf-input w-auto num-tabular"
              />
            </div>

            {loadingSlots ? (
              <p className="text-sm text-ink-muted py-4">Checking open times...</p>
            ) : slotData?.slots?.length > 0 ? (
              <div className="space-y-3">
                <p className="text-xs text-ink-muted num-tabular">
                  {slotData.availableSlotsCount} of {slotData.totalSlots} times open on {selectedDate}
                </p>
                <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2">
                  {slotData.slots.map((slot) => {
                    const isSelected = selectedSlot?.startTime === slot.startTime;
                    return (
                      <button
                        key={slot.startTime}
                        type="button"
                        disabled={!slot.isAvailable}
                        onClick={() => setSelectedSlot(slot)}
                        className={`py-2 px-2 text-center rounded-control text-sm font-medium border num-tabular transition-colors ${
                          !slot.isAvailable
                            ? 'bg-subtle text-ink-muted/60 border-line cursor-not-allowed line-through'
                            : isSelected
                            ? 'bg-wayfinding-600 text-white border-wayfinding-600'
                            : 'bg-surface hover:bg-wayfinding-50 hover:border-wayfinding-200 text-ink border-line'
                        }`}
                      >
                        {slot.startTime}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="p-4 bg-triage-urgentBg border border-triage-urgentBorder rounded-panel text-sm text-triage-urgent">
                This doctor does not have hours scheduled on {selectedDate}. Try another weekday.
              </div>
            )}
          </section>

          {/* Step 4: Notes */}
          <section className="space-y-2.5 pt-6 border-t border-line">
            <label htmlFor="visit-notes" className="text-base font-semibold text-ink block">
              4. Reason for visit (optional)
            </label>
            <textarea
              id="visit-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Briefly note what you would like to discuss, such as a follow-up or prescription refill."
              className="cf-input"
            />
          </section>
        </div>

        {/* Sticky summary slip */}
        <aside className="lg:col-span-4">
          <div className="bg-surface border border-line-strong rounded-ticket p-6 sticky top-24 space-y-5">
            <h2 className="text-base font-semibold text-ink">Visit summary</h2>

            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Department</dt>
                <dd className="font-medium text-ink text-right">{selectedDept?.name || 'Not chosen'}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Doctor</dt>
                <dd className="font-medium text-ink text-right">
                  {selectedDoctor?.userId?.name || 'Not chosen'}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Date</dt>
                <dd className="font-medium text-ink num-tabular text-right">{selectedDate}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Time</dt>
                <dd className="font-medium text-wayfinding-700 num-tabular text-right">
                  {selectedSlot ? `${selectedSlot.startTime} to ${selectedSlot.endTime}` : 'Pick a slot'}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Room</dt>
                <dd className="font-medium text-ink text-right">
                  {selectedDoctor?.roomNumber || 'Assigned on arrival'}
                </dd>
              </div>
            </dl>

            <div className="ticket-divider" />

            <div className="flex justify-between items-baseline">
              <span className="text-sm text-ink-secondary">Consultation fee</span>
              <span className="text-xl font-semibold text-ink num-tabular">
                ${selectedDoctor?.consultationFee || 50}
              </span>
            </div>

            <button
              type="button"
              onClick={handleConfirmBooking}
              disabled={bookingLoading || !selectedSlot}
              className="cf-btn-primary w-full py-3"
            >
              {bookingLoading ? 'Booking...' : 'Confirm appointment'}
            </button>

            <p className="text-xs text-ink-muted leading-relaxed">
              Your slot is reserved immediately once confirmed and can be cancelled anytime before check-in.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default BookAppointmentPage;
