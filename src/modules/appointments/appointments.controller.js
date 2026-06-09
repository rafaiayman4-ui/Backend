import crypto from 'crypto';
import pool from '../../config/db.js';
import { success, error } from '../../utils/response.js';
import { APPOINTMENT_STATUS, ROLES } from '../../config/constants.js';
import * as queries from './appointments.queries.js';
import * as availabilityQueries from '../availability/availability.queries.js';
import { sendNotification } from '../../utils/notifications.js';
import { syncAppointmentToMongo } from '../../utils/sync.js';
// We'll reimplement the check here or we could import it, but it requires the request logic
// For re-verifying, let's keep it simple or abstract it out. Re-verification logic:

// 1. Reserve a slot before payment
export const reserveSlot = async (req, res) => {
  const { shopId, serviceId, date, startTime } = req.body;
  if (!shopId || !serviceId || !date || !startTime) {
    return error(res, 'shopId, serviceId, date, and startTime required');
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    // Calculate start/end time
    const [serviceRows] = await connection.execute(queries.getServiceDetails, [serviceId, shopId]);
    if (serviceRows.length === 0) {
      connection.release();
      return error(res, 'Service not found', 404);
    }
    const { duration_minutes } = serviceRows[0];
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(startTime)) {
      connection.release();
      return error(res, 'Invalid date or time format. Use YYYY-MM-DD and HH:MM.', 400);
    }
    const apptStart = new Date(`${date}T${startTime}:00`);
    if (isNaN(apptStart.getTime())) {
      connection.release();
      return error(res, 'Invalid date or time value.', 400);
    }
    const apptEnd = new Date(apptStart.getTime() + duration_minutes * 60000);

    // 1. Check existing appointments
    const [overlapRows] = await connection.execute(`
      SELECT COUNT(*) as count FROM appointments
      WHERE shop_id = ? AND status != 'CANCELLED'
      AND start_time < ? AND end_time > ?
    `, [shopId, apptEnd, apptStart]);

    // 2. Check active locks (< 10 mins old) from OTHER clients
    const [lockRows] = await connection.execute(`
      SELECT COUNT(*) as count FROM appointment_locks
      WHERE shop_id = ? AND start_time < ? AND end_time > ?
      AND locked_at > DATE_SUB(NOW(), INTERVAL 10 MINUTE)
      AND client_id != ?
    `, [shopId, apptEnd, apptStart, req.userId]);

    const [shopRows] = await connection.execute(availabilityQueries.getShopChairs, [shopId]);
    const chairs = shopRows[0]?.chairs || 1;

    if ((overlapRows[0].count + lockRows[0].count) >= chairs) {
      await connection.rollback();
      return error(res, 'Slot is already taken or reserved', 409);
    }

    // Clean up any old locks for this specific user/slot to prevent duplicates
    await connection.execute(`
      DELETE FROM appointment_locks 
      WHERE client_id = ? AND shop_id = ? AND start_time = ? AND end_time = ?
    `, [req.userId, shopId, apptStart, apptEnd]);

    const lockId = crypto.randomUUID();
    await connection.execute(`
      INSERT INTO appointment_locks (id, shop_id, service_id, start_time, end_time, client_id)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [lockId, shopId, serviceId, apptStart, apptEnd, req.userId]);

    await connection.commit();
    return success(res, { lockId }, 201, 'Slot reserved for 10 minutes');
  } catch (err) {
    await connection.rollback();
    console.error(err);
    return error(res, 'Error reserving slot', 500);
  } finally {
    connection.release();
  }
};

export const createAppointment = async (req, res) => {
  const { shopId, serviceId, date, startTime, lockId } = req.body;
  if (!shopId || !serviceId || !date || !startTime) {
    return error(res, 'shopId, serviceId, date, and startTime required');
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    // Re-verify availability inside transaction (best effort via SELECT... FOR SHARE could be used, but let's just do logic)
    const [serviceRows] = await connection.execute(queries.getServiceDetails, [serviceId, shopId]);
    if (serviceRows.length === 0) {
       connection.release();
       return error(res, 'Service not found', 404);
    }
    const { price, duration_minutes, shop_name } = serviceRows[0];

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(startTime)) {
      connection.release();
      return error(res, 'Invalid date or time format. Use YYYY-MM-DD and HH:MM.', 400);
    }
    const apptStart = new Date(`${date}T${startTime}:00`);
    if (isNaN(apptStart.getTime())) {
      connection.release();
      return error(res, 'Invalid date or time value.', 400);
    }
    const apptEnd = new Date(apptStart.getTime() + duration_minutes * 60000);

    // Overlap check query
    const [overlapRows] = await connection.execute(`
      SELECT COUNT(*) as count FROM appointments
      WHERE shop_id = ?
      AND status != 'CANCELLED'
      AND DATE(start_time) = ?
      AND start_time < ? 
      AND end_time > ?
    `, [shopId, date, apptEnd, apptStart]);

    const overlapCount = overlapRows[0].count;

    const [shopRows] = await connection.execute(availabilityQueries.getShopChairs, [shopId]);
    if (shopRows.length === 0) {
      connection.release();
      return error(res, 'Shop not found', 404);
    }
    const chairs = shopRows[0].chairs;

    if (overlapCount >= chairs) {
      connection.release();
      return error(res, 'Time slot no longer available', 409);
    }

    const id = crypto.randomUUID();
    await connection.execute(queries.insertAppointment, [
      id, req.userId, shopId, serviceId, apptStart, apptEnd, price
    ]);

    // Remove the lock if used
    if (lockId) {
      await connection.execute('DELETE FROM appointment_locks WHERE id = ?', [lockId]);
    }

    await connection.commit();

    // Sync to MongoDB for analytics
    syncAppointmentToMongo({
      id, shop_id: shopId, client_id: req.userId, price, status: APPOINTMENT_STATUS.UPCOMING, start_time: apptStart
    });

    // Async notification
    sendNotification(req.userId, {
      title: 'Rendez-vous confirmé !',
      body: `Votre séance chez ${shop_name} est réservée pour le ${date} à ${startTime}.`,
      data: { appointmentId: id }
    });

    return success(res, { appointmentId: id }, 201, 'Appointment confirmed');
  } catch (err) {
    await connection.rollback();
    console.error(err);
    return error(res, 'Error creating appointment', 500);
  } finally {
    connection.release();
  }
};

export const listMyAppointments = async (req, res) => {
  try {
    const [rows] = await pool.execute(queries.getClientAppointments, [req.userId]);
    return success(res, rows);
  } catch (err) {
    console.error(err);
    return error(res, 'Error fetching appointments', 500);
  }
};

export const listShopAppointments = async (req, res) => {
  if (!req.shopId) return error(res, 'No shop associated with account', 400);
  const { date } = req.query;
  if (!date) return error(res, 'date query parameter required (YYYY-MM-DD)', 400);

  try {
    const [rows] = await pool.execute(queries.getShopAppointmentsDate, [req.shopId, date]);
    return success(res, rows);
  } catch (err) {
    console.error(err);
    return error(res, 'Error fetching appointments', 500);
  }
};

export const cancelAppointment = async (req, res) => {
  const { id } = req.params;
  
  try {
    const [rows] = await pool.execute(queries.getAppointmentById, [id]);
    if (rows.length === 0) return error(res, 'Appointment not found', 404);
    
    const appt = rows[0];
    
    // Authorization
    if (req.userRole === ROLES.CLIENT && appt.client_id !== req.userId) {
      return error(res, 'Unauthorized', 403);
    }
    if (req.userRole === ROLES.BARBER && appt.shop_id !== req.shopId) {
      return error(res, 'Unauthorized', 403);
    }

    await pool.execute(queries.updateAppointmentStatus, [APPOINTMENT_STATUS.CANCELLED, id]);

    // Sync status to MongoDB
    syncAppointmentToMongo({ ...appt, status: APPOINTMENT_STATUS.CANCELLED });

    // Async notification
    sendNotification(appt.client_id, {
      title: 'Rendez-vous annulé',
      body: `Votre rendez-vous chez ${appt.shop_name} le ${new Date(appt.start_time).toLocaleDateString()} a été annulé.`,
      data: { appointmentId: id }
    });

    return success(res, null, 200, 'Appointment cancelled');
  } catch (err) {
    console.error(err);
    return error(res, 'Error cancelling appointment', 500);
  }
};

export const completeAppointment = async (req, res) => {
  const { id } = req.params;
  
  if (!req.shopId) return error(res, 'Only barbers can complete appointments', 403);

  try {
    const [rows] = await pool.execute(queries.getAppointmentById, [id]);
    if (rows.length === 0) return error(res, 'Appointment not found', 404);
    
    const appt = rows[0];
    if (appt.shop_id !== req.shopId) return error(res, 'Unauthorized', 403);

    await pool.execute(queries.updateAppointmentStatus, [APPOINTMENT_STATUS.COMPLETED, id]);

    // Sync status to MongoDB
    syncAppointmentToMongo({ ...appt, status: APPOINTMENT_STATUS.COMPLETED });
    return success(res, null, 200, 'Appointment marked as completed');
  } catch (err) {
    console.error(err);
    return error(res, 'Error completing appointment', 500);
  }
};

export const getSingleAppointment = async (req, res) => {
  const { id } = req.params;
  
  try {
    const [rows] = await pool.execute(queries.getAppointmentById, [id]);
    if (rows.length === 0) return error(res, 'Appointment not found', 404);
    
    const appt = rows[0];
    if (req.userRole === ROLES.CLIENT && appt.client_id !== req.userId) return error(res, 'Unauthorized', 403);
    if (req.userRole === ROLES.BARBER && appt.shop_id !== req.shopId) return error(res, 'Unauthorized', 403);

    return success(res, appt);
  } catch (err) {
    console.error(err);
    return error(res, 'Error fetching appointment', 500);
  }
};
