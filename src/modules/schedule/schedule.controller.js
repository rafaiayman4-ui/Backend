import crypto from 'crypto';
import pool from '../../config/db.js';
import { success, error } from '../../utils/response.js';
import * as queries from './schedule.queries.js';

export const getMyOperatingHours = async (req, res) => {
  if (!req.shopId) return error(res, 'No shop associated with account', 400);

  try {
    const [rows] = await pool.execute(queries.getOperatingHours, [req.shopId]);
    return success(res, rows);
  } catch (err) {
    console.error(err);
    return error(res, 'Error fetching operating hours', 500);
  }
};

export const updateMyOperatingHours = async (req, res) => {
  const { schedule } = req.body; 
  // Expects schedule: [{ day_of_week: 0, is_closed: true, open_time: '09:00', close_time: '18:00' }, ...]
  
  if (!req.shopId) return error(res, 'No shop associated with account', 400);
  if (!Array.isArray(schedule) || schedule.length === 0) {
    return error(res, 'Schedule array is required');
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    for (const day of schedule) {
      const id = crypto.randomUUID();
      const dayOfWeek = day.dayOfWeek ?? day.day_of_week;
      const isClosed = day.isClosed ?? day.is_closed;
      const openTime = day.openTime ?? day.open_time;
      const closeTime = day.closeTime ?? day.close_time;

      if (dayOfWeek === undefined || isClosed === undefined) {
        console.warn('Missing dayOfWeek or isClosed for day:', day);
        continue;
      }

      await connection.execute(queries.upsertOperatingHours, [
        id, 
        req.shopId, 
        dayOfWeek, 
        isClosed ? 1 : 0, 
        openTime || null, 
        closeTime || null
      ]);
    }

    await connection.commit();
    return success(res, null, 200, 'Operating hours updated');
  } catch (err) {
    await connection.rollback();
    console.error(err);
    return error(res, 'Error updating operating hours', 500);
  } finally {
    connection.release();
  }
};

export const getCalendar = async (req, res) => {
  if (!req.shopId) return error(res, 'No shop associated with account', 400);
  
  const { from, to } = req.query;
  if (!from || !to) return error(res, 'from and to dates are required (YYYY-MM-DD)');

  try {
    const [rows] = await pool.execute(queries.getCalendarAppointments, [
      req.shopId, from, to
    ]);
    return success(res, rows);
  } catch (err) {
    console.error(err);
    return error(res, 'Error fetching calendar appointments', 500);
  }
};
