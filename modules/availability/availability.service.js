import { startOfDay, endOfDay, addMinutes, isBefore, isAfter, parseISO, getDay } from 'date-fns';
import { zonedTimeToUtc, utcToZonedTime, format } from 'date-fns-tz';
import Barber      from '../../models/Barber.model.js';
import Service     from '../../models/Service.model.js';
import Appointment from '../../models/Appointment.model.js';

// ─────────────────────────────────────────────────────────────────────────────
// HELPER: Check if two time windows overlap
// ─────────────────────────────────────────────────────────────────────────────
const overlaps = (candidateStart, candidateEnd, blockedStart, blockedEnd) => {
  return isBefore(candidateStart, blockedEnd) && isAfter(candidateEnd, blockedStart);
};

// ─────────────────────────────────────────────────────────────────────────────
// HELPER: Convert "HH:mm" string + a date + timezone → UTC Date object
// This is critical — the DB stores UTC, schedule stores local "HH:mm"
// ─────────────────────────────────────────────────────────────────────────────
const toUtcDate = (dateStr, timeStr, timezone) => {
  const localDateTimeStr = `${dateStr}T${timeStr}:00`; // e.g. "2025-08-15T09:00:00"
  return zonedTimeToUtc(localDateTimeStr, timezone);
};

// ─────────────────────────────────────────────────────────────────────────────
// MAIN EXPORT
// ─────────────────────────────────────────────────────────────────────────────
export const getAvailableSlots = async ({ shopId, barberId, serviceId, targetDate, timezone }) => {

  // ── STEP 1: Reject past dates ─────────────────────────────────────────────
  const today = startOfDay(new Date());
  const requestedDay = startOfDay(parseISO(targetDate)); // targetDate = "YYYY-MM-DD"
  if (isBefore(requestedDay, today)) {
    return { available: [], reason: 'Date is in the past' };
  }

  // ── STEP 2: Load barber + check day-of-week schedule ──────────────────────
  const barber = await Barber.findOne({ _id: barberId, shopId, isActive: true }).lean();
  if (!barber) throw new Error('Barber not found or inactive');

  const dayOfWeek = getDay(requestedDay); // 0 (Sun) – 6 (Sat)
  const daySchedule = barber.schedule.find(s => s.dayOfWeek === dayOfWeek);

  // ── STEP 3: Barber not working this day ───────────────────────────────────
  if (!daySchedule || !daySchedule.isWorking) {
    return { available: [], reason: 'Barber does not work on this day' };
  }

  // ── STEP 4: Check approved day-off requests ───────────────────────────────
  const hasApprovedDayOff = barber.dayOffRequests.some(req => {
    if (req.status !== 'approved') return false;
    const offDay = startOfDay(new Date(req.date));
    return offDay.getTime() === requestedDay.getTime();
  });

  if (hasApprovedDayOff) {
    return { available: [], reason: 'Barber has an approved day off' };
  }

  // ── STEP 5: Load service ──────────────────────────────────────────────────
  const service = await Service.findOne({ _id: serviceId, shopId, isActive: true }).lean();
  if (!service) throw new Error('Service not found');

  const slotDuration = service.durationMinutes + service.bufferMinutes; // total time blocked per booking

  // ── STEP 6: Build shift window in UTC ─────────────────────────────────────
  const shiftStart = toUtcDate(targetDate, daySchedule.startTime, timezone);
  const shiftEnd   = toUtcDate(targetDate, daySchedule.endTime,   timezone);

  // ── STEP 7: Fetch existing appointments for this barber on this date ───────
  const existingAppointments = await Appointment.find({
    shopId,
    barberId,
    status:    { $nin: ['cancelled', 'no_show'] },
    startTime: { $lt: shiftEnd   },
    endTime:   { $gt: shiftStart },
  })
  .select('startTime endTime')
  .lean();

  // ── STEP 8: Build blocked windows list ───────────────────────────────────
  const blockedWindows = existingAppointments.map(appt => ({
    start: new Date(appt.startTime),
    end:   new Date(appt.endTime),
  }));

  // ── STEP 9: Walk shift window and collect open slots ──────────────────────
  const availableSlots = [];
  let cursor = shiftStart;

  while (true) {
    const slotEnd = addMinutes(cursor, slotDuration);

    // Slot would overflow past the end of the barber's shift
    if (isAfter(slotEnd, shiftEnd)) break;

    // Check collision against every blocked window
    const isBlocked = blockedWindows.some(w => overlaps(cursor, slotEnd, w.start, w.end));

    if (!isBlocked) {
      availableSlots.push({
        startTime: cursor.toISOString(),
        endTime:   addMinutes(cursor, service.durationMinutes).toISOString(), // client-visible end (no buffer shown)
      });
    }

    // Advance cursor by full slot (duration + buffer)
    cursor = addMinutes(cursor, slotDuration);
  }

  // ── STEP 10: Return ───────────────────────────────────────────────────────
  return { available: availableSlots };
};
