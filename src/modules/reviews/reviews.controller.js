import crypto from 'crypto';
import pool from '../../config/db.js';
import { success, error } from '../../utils/response.js';
import { APPOINTMENT_STATUS } from '../../config/constants.js';
import * as queries from './reviews.queries.js';

export const createReview = async (req, res) => {
  const { appointmentId, rating, comment } = req.body;
  if (!appointmentId || !rating || rating < 1 || rating > 5) {
    return error(res, 'Valid rating (1-5) and appointment_id are required');
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [apptRows] = await connection.execute(queries.checkAppointmentForReview, [appointmentId, req.userId]);
    if (apptRows.length === 0) {
      connection.release();
      return error(res, 'Appointment not found or unauthorized', 404);
    }
    
    if (apptRows[0].status !== APPOINTMENT_STATUS.COMPLETED) {
      connection.release();
      return error(res, 'You can only review completed appointments', 400);
    }

    const shopId = apptRows[0].shop_id;
    const reviewId = crypto.randomUUID();

    // Check if review exists (database has unique restraint on appointment_id so it will throw error anyway, but catching is fine too)
    try {
      await connection.execute(queries.insertReview, [
        reviewId, appointmentId, shopId, req.userId, rating, comment || null
      ]);
    } catch (dbErr) {
      if (dbErr.code === 'ER_DUP_ENTRY') {
         connection.release();
         return error(res, 'Review already exists for this appointment', 400);
      }
      throw dbErr;
    }

    // Update Shop Average
    await connection.execute(queries.updateShopRating, [rating, shopId]);

    await connection.commit();
    return success(res, null, 201, 'Review submitted successfully');
  } catch (err) {
    await connection.rollback();
    console.error(err);
    return error(res, 'Error submitting review', 500);
  } finally {
    connection.release();
  }
};

export const listShopReviews = async (req, res) => {
  const { shopId } = req.params;

  try {
    const [rows] = await pool.execute(queries.getShopReviews, [shopId]);
    return success(res, rows);
  } catch (err) {
    console.error(err);
    return error(res, 'Error fetching reviews', 500);
  }
};
