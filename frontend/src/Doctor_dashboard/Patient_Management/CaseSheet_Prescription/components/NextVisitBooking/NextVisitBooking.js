import React, { useState, useEffect } from 'react';
import './NextVisitBooking.css';
import api, { API_ORIGIN, authHeaders } from '../../../../../utils/api';

const TIME_SLOTS = [
  '9:00 AM – 9:15 AM',
  '9:15 AM – 9:30 AM',
  '9:30 AM – 9:45 AM',
  '9:45 AM – 10:00 AM',
  '10:00 AM – 10:15 AM',
  '10:15 AM – 10:30 AM',
  '10:50 AM – 11:05 AM',
  '11:05 AM – 11:20 AM',
  '11:20 AM – 11:35 AM',
  '11:35 AM – 11:50 AM',
  '11:50 AM – 12:05 PM',
  '12:05 PM – 12:20 PM',
  '1:35 PM – 1:50 PM',
  '1:50 PM – 2:05 PM',
  '2:05 PM – 2:20 PM',
  '2:20 PM – 2:35 PM',
  '2:35 PM – 2:50 PM',
  '2:50 PM – 3:05 PM',
  '3:25 PM – 3:40 PM',
  '3:40 PM – 3:55 PM',
  '3:55 PM – 4:10 PM',
  '4:10 PM – 4:25 PM',
  '4:25 PM – 4:40 PM',
  '4:40 PM – 4:55 PM',
];

const slotToDbTime = (slot) => {
  const start = slot.split('–')[0].trim();
  const [timePart, period] = start.split(' ');
  let [h, m] = timePart.split(':').map(Number);
  if (period === 'PM' && h !== 12) h += 12;
  if (period === 'AM' && h === 12) h = 0;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`;
};

const slotMinutes = (slot) => {
  const start = slot.split('–')[0].trim();
  const [timePart, period] = start.split(' ');
  let [h, m] = timePart.split(':').map(Number);
  if (period === 'PM' && h !== 12) h += 12;
  if (period === 'AM' && h === 12) h = 0;
  return h * 60 + m;
};

const todayStr = () => new Date().toISOString().slice(0, 10);
const nowMinutes = () => { const n = new Date(); return n.getHours() * 60 + n.getMinutes(); };

const NextVisitBooking = ({ patientDbId, doctorId, readOnly, initialDate, initialSlot, onBooked }) => {
  const [isOpen, setIsOpen]             = useState(false);
  const [selectedDate, setSelectedDate] = useState('');
  const [bookedDbTimes, setBookedDbTimes] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [booking, setBooking]           = useState(false);
  const [bookedInfo, setBookedInfo]     = useState(
    initialDate ? { date: initialDate, slot: initialSlot || null } : null
  );

  // Sync when parent loads data (initialDate/initialSlot arrive after async fetch)
  useEffect(() => {
    if (initialDate) {
      setBookedInfo(prev => {
        if (prev && prev.date === initialDate) return prev;
        return { date: initialDate, slot: initialSlot || null };
      });
    }
  }, [initialDate, initialSlot]); // eslint-disable-line react-hooks/exhaustive-deps

  const openModal = () => {
    setIsOpen(true);
    setSelectedDate('');
    setSelectedSlot('');
    setBookedDbTimes([]);
  };

  const closeModal = () => {
    setIsOpen(false);
    setSelectedDate('');
    setSelectedSlot('');
    setBookedDbTimes([]);
  };

  useEffect(() => {
    if (!selectedDate) return;
    setLoadingSlots(true);
    setSelectedSlot('');
    api(`/doctor/slots?date=${selectedDate}`)
      .then(json => setBookedDbTimes(json?.success ? json.data : []))
      .catch(() => setBookedDbTimes([]))
      .finally(() => setLoadingSlots(false));
  }, [selectedDate]);

  const handleBook = async () => {
    if (!selectedDate || !selectedSlot || !patientDbId || !doctorId) return;
    setBooking(true);
    try {
      const res = await fetch(`${API_ORIGIN}/api/appointments/book-patient`, {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          patient_db_id:    patientDbId,
          doctor_id:        doctorId,
          appointment_date: selectedDate,
          appointment_time: selectedSlot,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setBookedInfo({ date: selectedDate, slot: selectedSlot });
        onBooked?.(selectedDate);
        closeModal();
        alert(`Next visit booked!\nDate: ${selectedDate}\nSlot: ${selectedSlot}`);
      } else {
        alert(json.message || 'Booking failed. Please try again.');
      }
    } catch {
      alert('Booking failed. Please try again.');
    } finally {
      setBooking(false);
    }
  };

  const isToday = selectedDate === todayStr();

  return (
    <div className="nv-section section">
      <h3 className="section-title">Next Visit</h3>

      {bookedInfo ? (
        <div className="nv-booked-row">
          <span className="nv-booked-text">
            {bookedInfo.date}
            {bookedInfo.slot && <span className="nv-booked-slot"> &mdash; {bookedInfo.slot}</span>}
          </span>
          {!readOnly && (
            <button className="nv-change-btn" onClick={openModal}>Change</button>
          )}
        </div>
      ) : readOnly ? (
        <p className="nv-empty">No next visit scheduled.</p>
      ) : (
        <button className="nv-schedule-btn" onClick={openModal}>+ Schedule Next Visit</button>
      )}

      {isOpen && (
        <div className="nv-overlay" onClick={closeModal}>
          <div className="nv-modal" onClick={e => e.stopPropagation()}>
            <button className="nv-close-btn" onClick={closeModal}>&#x2715;</button>
            <h3 className="nv-modal-title">Book Next Visit</h3>

            <div className="nv-date-group">
              <label className="nv-label">Select Date</label>
              <input
                type="date"
                className="nv-date-input"
                min={todayStr()}
                value={selectedDate}
                onChange={e => setSelectedDate(e.target.value)}
              />
            </div>

            {selectedDate && (
              loadingSlots ? (
                <p className="nv-loading">Loading available slots...</p>
              ) : (
                <>
                  <div className="nv-slot-header">
                    <span className="nv-slot-title">Select Time Slot</span>
                    <div className="nv-legend">
                      <span><span className="nv-dot nv-dot-free"></span>Available</span>
                      <span><span className="nv-dot nv-dot-booked"></span>Booked / Passed</span>
                    </div>
                  </div>

                  <div className="nv-slot-grid">
                    {TIME_SLOTS.map(slot => {
                      const isBooked  = bookedDbTimes.includes(slotToDbTime(slot));
                      const isPassed  = isToday && slotMinutes(slot) <= nowMinutes();
                      const disabled  = isBooked || isPassed;
                      const isSelected = selectedSlot === slot;
                      return (
                        <button
                          key={slot}
                          className={`nv-slot${disabled ? ' nv-slot-disabled' : ''}${isSelected ? ' nv-slot-selected' : ''}`}
                          disabled={disabled}
                          onClick={() => setSelectedSlot(slot)}
                        >
                          {slot}
                        </button>
                      );
                    })}
                  </div>

                  {selectedSlot && (
                    <div className="nv-selected-info">
                      <strong>Selected:</strong> {selectedDate} &mdash; {selectedSlot}
                    </div>
                  )}
                </>
              )
            )}

            <div className="nv-modal-actions">
              <button className="nv-btn nv-btn-cancel" onClick={closeModal}>Cancel</button>
              {selectedSlot && (
                <button
                  className="nv-btn nv-btn-confirm"
                  onClick={handleBook}
                  disabled={booking}
                >
                  {booking ? 'Booking...' : 'Book Appointment'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default NextVisitBooking;
