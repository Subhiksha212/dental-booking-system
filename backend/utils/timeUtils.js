/**
 * Validates that a string is a real YYYY-MM-DD calendar date.
 */
const isValidDateString = (dateStr) => {
  if (!dateStr || typeof dateStr !== 'string') return false;
  const match = dateStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const d = new Date(Date.UTC(year, month - 1, day));
  return (
    d.getUTCFullYear() === year &&
    d.getUTCMonth() === month - 1 &&
    d.getUTCDate() === day
  );
};

/**
 * Returns local calendar date as YYYY-MM-DD.
 */
const getTodayLocalDate = () => new Date().toLocaleDateString('en-CA');

/**
 * Returns true if dateStr (YYYY-MM-DD) is strictly before today's local date.
 */
const isPastDate = (dateStr) => {
  if (!isValidDateString(dateStr)) return false;
  return dateStr.trim() < getTodayLocalDate();
};

/**
 * Parses a slot/time string such as "9:00 AM - 9:15 AM", "9:00 AM – 9:15 AM",
 * "09:00 AM", "14:30", or "14:30:00" into normalized "HH:MM:SS".
 * Returns null if the input does not match a valid time format (never produces NaN/undefined).
 */
const parseAppointmentTime = (raw) => {
  if (!raw || typeof raw !== 'string') return null;
  const rawTime = raw.split(/[–-]/)[0].trim();
  const match = rawTime.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?$/i);
  if (!match) return null;

  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const seconds = match[3] ? Number(match[3]) : 0;
  const period = match[4] ? match[4].toUpperCase() : null;

  if (!Number.isInteger(hours) || !Number.isInteger(minutes) || !Number.isInteger(seconds)) return null;
  if (minutes < 0 || minutes > 59 || seconds < 0 || seconds > 59) return null;

  if (period) {
    if (hours < 1 || hours > 12) return null;
    if (period === 'PM' && hours !== 12) hours += 12;
    if (period === 'AM' && hours === 12) hours = 0;
  } else if (hours < 0 || hours > 23) {
    return null;
  }

  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
};

const parseSlotToDbTime = parseAppointmentTime;

module.exports = {
  isValidDateString,
  getTodayLocalDate,
  isPastDate,
  parseAppointmentTime,
  parseSlotToDbTime,
};
