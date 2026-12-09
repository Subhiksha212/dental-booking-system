import React, { useMemo, useCallback, useState, useEffect } from 'react';
import "../../reschedule.css";
import { API_ORIGIN } from "../../../../utils/api";

// =====================
// CONSTANTS
// =====================
const TIME_SLOT_GROUPS = {
  Slots: [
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
  ],
};

// =====================
// UTIL FUNCTIONS
// =====================

const getTodayDate = () =>
  new Date().toLocaleDateString('en-CA');

const parseTimeToMinutes = (timeString) => {
  const startTime = timeString.split(' – ')[0];
  const [time, period] = startTime.split(' ');
  const [hours, minutes] = time.split(':').map(Number);

  let total = hours * 60 + minutes;

  if (period === 'PM' && hours !== 12) total += 720;
  if (period === 'AM' && hours === 12) total -= 720;

  return total;
};

const getCurrentTimeInMinutes = () => {
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes();
};

const isTimeSlotPassed = (slot, selectedDate, today) => {
  if (selectedDate !== today) return false;

  return (
    getCurrentTimeInMinutes() >=
    parseTimeToMinutes(slot)
  );
};

const slotToDbTime = (slot) => {
  const startTime = slot.split(' – ')[0];
  const [time, period] = startTime.split(' ');
  let [h, m] = time.split(':').map(Number);
  if (period === 'PM' && h !== 12) h += 12;
  if (period === 'AM' && h === 12) h = 0;
  return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:00`;
};

// =====================
// COMPONENT
// =====================

function TimeSlotStep({
  selectedSlot,
  selectedDate,
  onSlotChange,
  doctorId,
}) {
  const [bookedTimes, setBookedTimes] = useState([]);
  const today = useMemo(() => getTodayDate(), []);

  useEffect(() => {
    if (!selectedDate) return;
    let url = `${API_ORIGIN}/api/appointments/by-date?date=${selectedDate}`;
    if (doctorId) url += `&doctor_id=${doctorId}`;
    fetch(url)
      .then(r => r.json())
      .then(d => {
        if (d.success) setBookedTimes(d.data.map(a => a.appointment_time));
      })
      .catch(() => {});
  }, [selectedDate, doctorId]);

  const slotGroupsWithStatus = useMemo(() => {

    return Object.entries(TIME_SLOT_GROUPS).map(
      ([groupName, slots]) => ({
        name: groupName,

        slots: slots.map((slot) => {
          const dbTime = slotToDbTime(slot);
          const booked = bookedTimes.some(t => t.startsWith(dbTime.slice(0, 5)));

          const passed = isTimeSlotPassed(
            slot,
            selectedDate,
            today
          );

          return {
            time: slot,
            isBooked: booked,
            isPassed: passed,
            isDisabled: booked || passed,
          };

        }),

      })
    );

  }, [selectedDate, today, bookedTimes]);

  const handleSlotClick = useCallback(
    (slot) => {
      if (!slot.isDisabled) {
        onSlotChange(slot.time);
      }
    },
    [onSlotChange]
  );

  // =====================
  // RENDER
  // =====================

  return (
    <div className="form-step">

      {/* HEADER */}
      <div className="time-header">

        <h3>Select Time Slot</h3>

        <div className="slot-legend">
          <span>
            <span className="legend available"></span>
            Available
          </span>

          <span>
            <span className="legend booked"></span>
            Booked / Passed
          </span>
        </div>

      </div>

      {/* SLOTS */}
      {slotGroupsWithStatus.map((group) => (
        <div key={group.name} className="slot-section">

          <div className="slot-grid">

            {group.slots.map((slotInfo) => (
              <button
                key={slotInfo.time}
                className={`slot-button
                  ${selectedSlot === slotInfo.time ? 'selected' : ''}
                  ${slotInfo.isBooked ? 'booked' : ''}
                  ${slotInfo.isPassed ? 'passed' : ''}
                `}
                onClick={() => handleSlotClick(slotInfo)}
                disabled={slotInfo.isDisabled}
              >
                {slotInfo.time}
              </button>
            ))}

          </div>

        </div>
      ))}

      {/* SELECTED SLOT */}
      {selectedSlot && (
        <div className="selected-info">
          <strong>Selected Time Slot:</strong> {selectedSlot}
        </div>
      )}

    </div>
  );
}

export default TimeSlotStep;
