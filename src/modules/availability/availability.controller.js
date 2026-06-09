import pool from '../../config/db.js';
import { success, error } from '../../utils/response.js';
import { generateTimeSlots } from '../../utils/timeSlots.js';
import * as queries from './availability.queries.js';

export const getAvailability = async (req, res) => {
  const { shopId } = req.params;
  const { date, serviceId } = req.query; // date should be YYYY-MM-DD

  if (!date || !serviceId) {
    return error(res, 'date and serviceId are required');
  }

  // Parse day_of_week (0=Sun to 6=Sat) - Careful with timezone, assuming local/straight split is fine
  const dateObj = new Date(`${date}T12:00:00Z`); // Force middle of day to avoid timezone slip
  if (isNaN(dateObj.getTime())) return error(res, 'Invalid date format');
  const dayOfWeek = dateObj.getUTCDay();

  try {
    // 1. Get Operating Hours
    const [opsRows] = await pool.execute(queries.getOperatingDay, [shopId, dayOfWeek]);
    if (opsRows.length === 0 || opsRows[0].is_closed) {
      return success(res, { slots: [] });
    }
    const { open_time, close_time } = opsRows[0];
    if (!open_time || !close_time) return success(res, { slots: [] });

    // 2. Get Service Duration
    const [serviceRows] = await pool.execute(queries.getServiceDuration, [serviceId, shopId]);
    if (serviceRows.length === 0) return error(res, 'Service not found or inactive', 404);
    const durationMinutes = serviceRows[0].duration_minutes;

    // 3. Generate baseline slots
    const possibleSlots = generateTimeSlots(open_time, close_time, durationMinutes);
    if (possibleSlots.length === 0) return success(res, { slots: [] });

    // 4. Get Shop Chairs 
    const [shopRows] = await pool.execute(queries.getShopChairs, [shopId]);
    if (shopRows.length === 0) return error(res, 'Shop not found', 404);
    const chairs = shopRows[0].chairs;

    // 5. Get existing appointments for the day
    const [apptRows] = await pool.execute(queries.getDayAppointments, [shopId, date]);

    // 6. Classify slots by overlap count vs chair capacity
    const availableSlots = [];
    const takenSlots = [];
    for (const slotStr of possibleSlots) {
      const slotStart = new Date(`${date}T${slotStr}:00`);
      const slotEnd = new Date(slotStart.getTime() + durationMinutes * 60000);

      let overlapCount = 0;
      for (const appt of apptRows) {
        const apptStart = new Date(appt.start_time);
        const apptEnd = new Date(appt.end_time);
        if (slotStart < apptEnd && slotEnd > apptStart) {
          overlapCount++;
        }
      }

      if (overlapCount < chairs) {
        availableSlots.push(slotStr);
      } else {
        takenSlots.push(slotStr);
      }
    }

    return success(res, { slots: availableSlots, taken: takenSlots });
  } catch (err) {
    console.error(err);
    return error(res, 'Error calculating availability', 500);
  }
};
