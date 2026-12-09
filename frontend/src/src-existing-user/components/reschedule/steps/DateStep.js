import React, { useMemo } from "react";
import '../../reschedule.css';
const LAST_SLOT_HOUR = 17; // 5 PM
const TOTAL_BOOKING_DAYS = 7;

const formatDate = (date) => {
  return date.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const generateAvailableDates = () => {
  const dates = [];
  const now = new Date();

  const cursor = new Date();
  if (now.getHours() >= LAST_SLOT_HOUR) {
    cursor.setDate(cursor.getDate() + 1);
  }

  while (dates.length < TOTAL_BOOKING_DAYS) {
    if (cursor.getDay() !== 0) { // 0 = Sunday — hospital holiday
      dates.push(new Date(cursor));
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  return dates;
};

function DateStep({ selectedDate, onDateChange }) {

  const availableDates = useMemo(
    () => generateAvailableDates(),
    []
  );

  return (
    <div className="form-step">

      <h3 className="section-title">
        Select Appointment Date
      </h3>

      <div className="date-button-grid">
        {availableDates.map((date) => {
          const value = date.toISOString().split("T")[0];

          return (
            <button
              key={value}
              className={`date-btn ${
                selectedDate === value ? "selected" : ""
              }`}
              onClick={() => onDateChange(value)}
            >
              {formatDate(date)}
            </button>
          );
        })}
      </div>

    </div>
  );
}

export default DateStep;