import crypto from 'crypto';
import pool from '../../config/db.js';
import { success, error } from '../../utils/response.js';
import * as queries from './services.queries.js';

export const listMyServices = async (req, res) => {
  if (!req.shopId) return error(res, 'No shop associated with account', 400);

  try {
    const [rows] = await pool.execute(queries.getMyShopServices, [req.shopId]);
    return success(res, rows);
  } catch (err) {
    console.error(err);
    return error(res, 'Error listing services', 500);
  }
};

export const createService = async (req, res) => {
  const { name, price, durationMinutes } = req.body;
  if (!name || price === undefined || durationMinutes === undefined) {
    return error(res, 'Name, price, and duration required');
  }
  if (!req.shopId) return error(res, 'No shop associated with account', 400);

  try {
    const id = crypto.randomUUID();
    await pool.execute(queries.insertService, [
      id, req.shopId, name, price, durationMinutes
    ]);

    return success(res, { id }, 201, 'Service created');
  } catch (err) {
    console.error(err);
    return error(res, 'Error creating service', 500);
  }
};

export const editService = async (req, res) => {
  const { id } = req.params;
  const { name, price, durationMinutes } = req.body;
  if (!name || price === undefined || durationMinutes === undefined) {
    return error(res, 'Name, price, and duration required');
  }

  try {
    const [result] = await pool.execute(queries.updateService, [
      name, price, durationMinutes, id, req.shopId
    ]);

    if (result.affectedRows === 0) {
      return error(res, 'Service not found or unauthorized', 404);
    }

    return success(res, null, 200, 'Service updated');
  } catch (err) {
    console.error(err);
    return error(res, 'Error updating service', 500);
  }
};

export const deleteService = async (req, res) => {
  const { id } = req.params;

  try {
    const [result] = await pool.execute(queries.deleteService, [id, req.shopId]);

    if (result.affectedRows === 0) {
      return error(res, 'Service not found or unauthorized', 404);
    }

    return success(res, null, 200, 'Service deleted');
  } catch (err) {
    console.error(err);
    return error(res, 'Error deleting service', 500);
  }
};
