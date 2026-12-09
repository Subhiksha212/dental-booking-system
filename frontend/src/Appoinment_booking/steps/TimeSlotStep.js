import React, { useMemo, useCallback } from 'react';
import '../styles.css';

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
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`;
};

// 🔴 CHECK IF SLOT IS ALREADY BOOKED
const isSlotBooked = (slot, selectedDate, appointments) => {
  if (!Array.isArray(appointments)) return false;
  const dbTimePrefix = slotToDbTime(slot).slice(0, 5);
  return appointments.some((appointment) => {
    if (appointment.appointment_time) {
      const parts = String(appointment.appointment_time).split(':');
      const normalizedPrefix = `${String(parts[0]).padStart(2, '0')}:${parts[1] || '00'}`;
      return normalizedPrefix === dbTimePrefix;
    }
    return appointment.date === selectedDate && appointment.slot === slot;
  });
};

// =====================
// COMPONENT
// =====================

function TimeSlotStep({
  selectedSlot,
  selectedDate,
  onSlotChange,
  appointments // 🔴 new prop
}) {

  const today = useMemo(() => getTodayDate(), []);

  const slotGroupsWithStatus = useMemo(() => {

    return Object.entries(TIME_SLOT_GROUPS).map(
      ([groupName, slots]) => ({
        name: groupName,

        slots: slots.map((slot) => {

          const booked = isSlotBooked(
            slot,
            selectedDate,
            appointments
          );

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

  }, [selectedDate, today, appointments]);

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