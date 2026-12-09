import React, { useMemo, useState, useEffect } from "react";
import DoctorSidebar from "../../components/DoctorSidebar";
import "../styles/MyAppointments.css";
import api from "../../../utils/api";

const weekdays = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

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
const formatTime = (t) => {
  if (!t) return '-';
  // If already formatted as "11:00 AM" by SQL TIME_FORMAT, return as-is
  if (/[AP]M$/i.test(String(t))) return String(t).trim();
  const [h, m] = String(t).split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 || 12;
  return `${String(hour).padStart(2,'0')}:${String(m).padStart(2,'0')} ${period}`;
};

const formatDateKey = (dateObj) => {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

const getMonthLabel = (dateObj) =>
  dateObj.toLocaleString("default", { month: "long", year: "numeric" });

const getCalendarCells = (viewDate) => {
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDay = new Date(year, month, 1);
  const startWeekday = firstDay.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < startWeekday; i++) cells.push(null);
  for (let day = 1; day <= daysInMonth; day++) cells.push(new Date(year, month, day));
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
};

const mapPopupStatus = (rawStatus = "") => {
  const s = rawStatus.toLowerCase();
  if (s === "completed")                               return "Completed";
  if (s === "accepted" || s === "approved")            return "Approve";
  if (s === "cancelled" || s === "rejected" || s === "redo") return "Redo";
  return "Pending";
};

const MyAppointments = () => {
  const [appointments, setAppointments] = useState([]);
  const [viewDate, setViewDate] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [popupOpen, setPopupOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedSlotAppt, setSelectedSlotAppt] = useState(null);

  useEffect(() => {
    api("/doctor/appointments?limit=100")
      .then((json) => {
        if (json?.success) setAppointments(json.data || []);
      })
      .catch((err) => {
        console.error("Error loading appointments:", err);
      });
  }, []);

  // Close the detail card on a click anywhere — except a booked tile, which
  // is left to its own onClick so switching between appointments still works.
  useEffect(() => {
    if (!selectedSlotAppt) return;
    const handleOutsideClick = (e) => {
      if (e.target.closest('.slot-tile.booked')) return;
      setSelectedSlotAppt(null);
    };
    document.addEventListener('click', handleOutsideClick);
    return () => document.removeEventListener('click', handleOutsideClick);
  }, [selectedSlotAppt]);

  const cells = useMemo(() => getCalendarCells(viewDate), [viewDate]);

  // MySQL returns DATE columns as a JS Date at local midnight — read it back
  // with local getters (not toISOString, which shifts to UTC and can land
  // on the previous day).
  const toDateKey = (d) => {
    if (d instanceof Date) {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `${y}-${m}-${day}`;
    }
    return String(d).slice(0, 10);
  };

  const appointmentDates = useMemo(
    () => new Set(appointments.map((a) => toDateKey(a.appointmentDate))),
    [appointments]
  );

  const selectedDateSchedules = useMemo(
    () => appointments.filter((item) => toDateKey(item.appointmentDate) === selectedDate),
    [selectedDate, appointments]
  );

  const goPrevMonth = () =>
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));

  const goNextMonth = () =>
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));

  const openDatePopup = (dateObj) => {
    setSelectedDate(formatDateKey(dateObj));
    setSelectedSlotAppt(null);
    setPopupOpen(true);
  };

  const closePopup = () => {
    setPopupOpen(false);
    setSelectedSlotAppt(null);
  };

  return (
    <div className="layout">
      <DoctorSidebar />

      <div className="dashboard">
        <h1 className="page-title">My Appointments</h1>

        <section className="page-card appointments-card">
          <div className="calendar-month-bar">
            <button className="month-nav-btn" onClick={goPrevMonth} type="button">◀</button>
            <h2 className="month-label">{getMonthLabel(viewDate)}</h2>
            <button className="month-nav-btn" onClick={goNextMonth} type="button">▶</button>
          </div>

          <div className="calendar-weekdays">
            {weekdays.map((d) => <div key={d} className="weekday">{d}</div>)}
          </div>

          <div className="calendar-grid">
            {cells.map((dateObj, idx) => {
              if (!dateObj) return <div key={`empty-${idx}`} className="calendar-cell empty-cell" />;
              const key = formatDateKey(dateObj);
              const hasAppt = appointmentDates.has(key);
              return (
                <button
                  type="button"
                  key={key}
                  className="calendar-cell"
                  onClick={() => openDatePopup(dateObj)}
                >
                  <span className="day-number">{dateObj.getDate()}</span>
                  {hasAppt && <span className="dot" />}
                </button>
              );
            })}
          </div>
        </section>

        {popupOpen && (
          <div className="modal-overlay appointment-popup-overlay" onClick={closePopup}>
            <div className="appointment-popup" onClick={(e) => e.stopPropagation()}>
              <button className="popup-close-icon" onClick={closePopup} type="button" aria-label="Close">×</button>

              <div className="popup-title-strip">
                Appointments -{" "}
                {new Date(selectedDate).toLocaleDateString("en-GB", {
                  day: "2-digit", month: "long", year: "numeric"
                })}
              </div>

              <div className="popup-table-wrap">
                <div className="slot-legend-row">
                  <span className="slot-legend-item"><span className="slot-dot slot-dot-free"></span>Available</span>
                  <span className="slot-legend-item"><span className="slot-dot slot-dot-booked"></span>Booked (click for details)</span>
                </div>

                {selectedSlotAppt && (() => {
                  const uiStatus = mapPopupStatus(selectedSlotAppt.status);
                  return (
                    <div className="slot-detail-overlay" onClick={() => setSelectedSlotAppt(null)}>
                      <div className="slot-detail-card" onClick={(e) => e.stopPropagation()}>
                        <button className="slot-detail-close" onClick={() => setSelectedSlotAppt(null)} type="button" aria-label="Close details">×</button>
                        <div className="slot-detail-row"><span>Patient ID</span><strong>{selectedSlotAppt.patientId}</strong></div>
                        <div className="slot-detail-row"><span>Name</span><strong>{selectedSlotAppt.patientName}</strong></div>
                        <div className="slot-detail-row"><span>Phone</span><strong>{selectedSlotAppt.phone || '-'}</strong></div>
                        <div className="slot-detail-row"><span>Time Slot</span><strong>{formatTime(selectedSlotAppt.appointmentTime)}</strong></div>
                        <div className="slot-detail-row">
                          <span>Status</span>
                          <span className={`popup-status-pill ${
                            uiStatus === "Completed" ? "popup-status-approve" :
                            uiStatus === "Approve"   ? "popup-status-approve" :
                            uiStatus === "Redo"      ? "popup-status-redo"    :
                                                       "popup-status-pending"
                          }`}>
                            {uiStatus}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                <div className="slot-tile-grid">
                  {SLOTS.map((slot) => {
                    const startMin = slotStartMinutes(slot);
                    const match = selectedDateSchedules.find(
                      (item) => timeToMinutes(item.appointmentTime) === startMin
                    );
                    const isSelected = match && selectedSlotAppt?.appointmentId === match.appointmentId;

                    return (
                      <div
                        key={slot}
                        className={`slot-tile ${match ? 'booked' : 'free'} ${isSelected ? 'slot-tile-selected' : ''}`}
                        onClick={match ? () => setSelectedSlotAppt(match) : undefined}
                        role={match ? 'button' : undefined}
                        tabIndex={match ? 0 : undefined}
                      >
                        <div className="slot-tile-time">{slot}</div>
                        {match ? (
                          <div className="slot-tile-patient">{match.patientName}</div>
                        ) : (
                          <div className="slot-tile-free-label">Available</div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="popup-footer">
                <button className="popup-close-btn" onClick={closePopup} type="button">Close</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MyAppointments;
