import React, { useState, useEffect, useMemo } from 'react';
import Sidebar from '../../components/Sidebar';
import '../styles/MyAppointments.css';
import api from '../../../utils/api';

const monthNames = ['January','February','March','April','May','June',
  'July','August','September','October','November','December'];
const dayNames = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

const SLOTS = [
  '9:00 AM – 9:15 AM', '9:15 AM – 9:30 AM', '9:30 AM – 9:45 AM', '9:45 AM – 10:00 AM',
  '10:00 AM – 10:15 AM', '10:15 AM – 10:30 AM', '10:50 AM – 11:05 AM', '11:05 AM – 11:20 AM',
  '11:20 AM – 11:35 AM', '11:35 AM – 11:50 AM', '11:50 AM – 12:05 PM', '12:05 PM – 12:20 PM',
  '1:35 PM – 1:50 PM', '1:50 PM – 2:05 PM', '2:05 PM – 2:20 PM', '2:20 PM – 2:35 PM',
  '2:35 PM – 2:50 PM', '2:50 PM – 3:05 PM', '3:25 PM – 3:40 PM', '3:40 PM – 3:55 PM',
  '3:55 PM – 4:10 PM', '4:10 PM – 4:25 PM', '4:25 PM – 4:40 PM', '4:40 PM – 4:55 PM',
];

// Handles both "9:00 AM" (already formatted) and raw "09:00:00" 24-hour strings
const timeToMinutes = (raw) => {
  if (!raw) return null;
  const str = String(raw).trim();
  const ampm = str.match(/^(\d{1,2}):(\d{2})\s*([AP]M)$/i);
  if (ampm) {
    let h = Number(ampm[1]);
    const m = Number(ampm[2]);
    const p = ampm[3].toUpperCase();
    if (p === 'PM' && h !== 12) h += 12;
    if (p === 'AM' && h === 12) h = 0;
    return h * 60 + m;
  }
  const parts = str.split(':').map(Number);
  if (parts.length >= 2 && !Number.isNaN(parts[0])) return parts[0] * 60 + parts[1];
  return null;
};

const slotStartMinutes = (slot) => timeToMinutes(slot.split(' – ')[0]);

// Mock booked appointments for today (2026-09-30), the two slots right after 12 PM —
// used as a fallback so the slot-tile grid has something booked to preview.
const formatDateKey = (dateObj) => {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

// MySQL returns DATE columns as a JS Date at local midnight — read it back
// with local getters (not toISOString/String(), which can land on the wrong day).
const toDateKey = (d) => (d instanceof Date ? formatDateKey(d) : String(d).slice(0, 10));

const MyAppointments = () => {
  const [appointments, setAppointments] = useState([]);
  const [currentDate, setCurrentDate] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [selectedSlotAppt, setSelectedSlotAppt] = useState(null);

  useEffect(() => {
    api('/hod/my-appointments')
      .then((json) => {
        if (json?.success) setAppointments(json.data || []);
      })
      .catch((err) => {
        console.error('Error loading appointments:', err);
      });
  }, []);

  // Close the detail card on a click anywhere — except a booked tile, which
  // is left to its own onClick so switching between appointments still works.
  useEffect(() => {
    if (!selectedSlotAppt) return;
    const handleOutsideClick = (e) => {
      if (e.target.closest('.appt-slot-tile.booked')) return;
      setSelectedSlotAppt(null);
    };
    document.addEventListener('click', handleOutsideClick);
    return () => document.removeEventListener('click', handleOutsideClick);
  }, [selectedSlotAppt]);

  const appointmentMap = useMemo(() => {
    const map = {};
    appointments.forEach((a) => {
      const key = toDateKey(a.appointmentDate);
      if (!map[key]) map[key] = [];
      map[key].push(a);
    });
    return map;
  }, [appointments]);

  const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
  const firstDay   = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay();

  const calendarDays = [];
  for (let i = 0; i < firstDay; i++) calendarDays.push(null);
  for (let d = 1; d <= daysInMonth; d++) calendarDays.push(d);

  const isToday = (day) => {
    const today = new Date();
    return day === today.getDate() &&
      currentDate.getMonth() === today.getMonth() &&
      currentDate.getFullYear() === today.getFullYear();
  };

  const handleDateClick = (day) => {
    const dateStr = formatDateKey(new Date(currentDate.getFullYear(), currentDate.getMonth(), day));
    setSelectedDate({ dateStr, day });
    setSelectedSlotAppt(null);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedSlotAppt(null);
  };

  const getStatusBadgeClass = (status) =>
    status === 'Completed' ? 'status-completed' : 'status-pending';

  const selectedAppointments = selectedDate ? (appointmentMap[selectedDate.dateStr] || []) : [];

  const formatDateDisplay = (day) =>
    `${String(day).padStart(2, '0')} ${monthNames[currentDate.getMonth()]} ${currentDate.getFullYear()}`;

  return (
    <div className="layout">
      <Sidebar />
      <div className="dashboard">
        <h1 className="page-title">My Appointments</h1>

        <div className="calendar-card">
          <div className="calendar-header">
            <button className="nav-button nav-prev" onClick={() =>
              setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1))
            }>◀</button>
            <h2 className="month-year">
              {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
            </h2>
            <button className="nav-button nav-next" onClick={() =>
              setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1))
            }>▶</button>
          </div>

          <div className="calendar-container">
            <div className="day-names">
              {dayNames.map((d) => <div key={d} className="day-name">{d}</div>)}
            </div>

            <div className="calendar-grid">
              {calendarDays.map((day, index) => {
                const dateStr = day
                  ? formatDateKey(new Date(currentDate.getFullYear(), currentDate.getMonth(), day))
                  : null;
                const hasAppointments = day && !!appointmentMap[dateStr];
                return (
                  <div
                    key={index}
                    className={`calendar-day ${day ? 'active-day' : 'empty-day'} ${isToday(day) ? 'today' : ''} ${hasAppointments ? 'has-appointments' : ''}`}
                    onClick={() => day && handleDateClick(day)}
                  >
                    <span className="day-number">{day}</span>
                    {hasAppointments && <span className="appointment-dot"></span>}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {showModal && (
          <div className="appt-modal-overlay" onClick={closeModal}>
            <div className="appt-modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="appt-modal-header">
                <h2 className="appt-modal-title">
                  Appointments - {formatDateDisplay(selectedDate?.day)}
                </h2>
              </div>

              <div className="appt-modal-body">
                <div className="appt-slot-legend-row">
                  <span className="appt-slot-legend-item"><span className="appt-slot-dot appt-slot-dot-free"></span>Available</span>
                  <span className="appt-slot-legend-item"><span className="appt-slot-dot appt-slot-dot-booked"></span>Booked (click for details)</span>
                </div>

                {selectedSlotAppt && (
                  <div className="appt-slot-detail-overlay" onClick={() => setSelectedSlotAppt(null)}>
                    <div className="appt-slot-detail-card" onClick={(e) => e.stopPropagation()}>
                      <button className="appt-slot-detail-close" onClick={() => setSelectedSlotAppt(null)} type="button" aria-label="Close details">×</button>
                      <div className="appt-slot-detail-row"><span>Patient ID</span><strong>{selectedSlotAppt.patientId}</strong></div>
                      <div className="appt-slot-detail-row"><span>Name</span><strong>{selectedSlotAppt.patientName}</strong></div>
                      <div className="appt-slot-detail-row"><span>Phone</span><strong>{selectedSlotAppt.phone || '-'}</strong></div>
                      <div className="appt-slot-detail-row"><span>Time Slot</span><strong>{selectedSlotAppt.appointmentTime}</strong></div>
                      <div className="appt-slot-detail-row">
                        <span>Status</span>
                        <span className={`appt-status-badge ${getStatusBadgeClass(selectedSlotAppt.status)}`}>
                          {selectedSlotAppt.status}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                <div className="appt-slot-tile-grid">
                  {SLOTS.map((slot) => {
                    const startMin = slotStartMinutes(slot);
                    const match = selectedAppointments.find(
                      (apt) => timeToMinutes(apt.appointmentTime) === startMin
                    );
                    const isSelected = match && selectedSlotAppt?.appointmentId === match.appointmentId;

                    return (
                      <div
                        key={slot}
                        className={`appt-slot-tile ${match ? 'booked' : 'free'} ${isSelected ? 'appt-slot-tile-selected' : ''}`}
                        onClick={match ? () => setSelectedSlotAppt(match) : undefined}
                        role={match ? 'button' : undefined}
                        tabIndex={match ? 0 : undefined}
                      >
                        <div className="appt-slot-tile-time">{slot}</div>
                        {match ? (
                          <div className="appt-slot-tile-patient">{match.patientName}</div>
                        ) : (
                          <div className="appt-slot-tile-free-label">Available</div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="appt-modal-footer">
                <button className="appt-close-modal-button" onClick={closeModal}>
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MyAppointments;
