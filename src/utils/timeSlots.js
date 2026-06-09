/**
 * Generates an array of time slot strings formatted as "HH:MM"
 * @param {string} openTime - "HH:MM" or "HH:MM:SS"
 * @param {string} closeTime - "HH:MM" or "HH:MM:SS"
 * @param {number} durationMinutes - Interval in minutes
 * @returns {string[]} Array of slots
 */
export const generateTimeSlots = (openTime, closeTime, durationMinutes) => {
  if (!openTime || !closeTime || !durationMinutes) return [];

  const parseTime = (timeStr) => {
    const [hours, minutes] = timeStr.split(':').map(Number);
    return hours * 60 + (minutes || 0);
  };

  const formatTime = (minutesTotal) => {
    const h = Math.floor(minutesTotal / 60).toString().padStart(2, '0');
    const m = (minutesTotal % 60).toString().padStart(2, '0');
    return `${h}:${m}`;
  };

  const openMins = parseTime(openTime);
  const closeMins = parseTime(closeTime);
  
  const slots = [];
  let currentMins = openMins;

  // We can only generate slots that finish before or exactly at closeTime
  while (currentMins + durationMinutes <= closeMins) {
    slots.push(formatTime(currentMins));
    currentMins += durationMinutes;
  }

  return slots;
};
