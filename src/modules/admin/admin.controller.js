import pool from '../../config/db.js';
import { success, error } from '../../utils/response.js';
import { SHOP_STATUS } from '../../config/constants.js';
import * as queries from './admin.queries.js';
import { syncShopToMongo } from '../../utils/sync.js';
import { Subscription } from '../../models/subscription.model.js';

export const listPendingShops = async (req, res) => {
  try {
    const [rows] = await pool.execute(queries.getShopsByStatus, [SHOP_STATUS.PENDING]);
    return success(res, rows);
  } catch (err) {
    console.error(err);
    return error(res, 'Error fetching pending shops', 500);
  }
};

export const listAllShops = async (req, res) => {
  const { status, page = 1, limit = 50 } = req.query;
  const offset = (Math.max(1, parseInt(page)) - 1) * Math.min(100, parseInt(limit));
  const take = Math.min(100, parseInt(limit));

  try {
    let sql = queries.getAllShops;
    const params = [];

    if (status) {
      sql += ' WHERE status = ?';
      params.push(status);
    }
    sql += ' LIMIT ? OFFSET ?';
    params.push(take, offset);

    const [rows] = await pool.execute(sql, params);
    
    // Fetch subscriptions from Mongo
    const shopIds = rows.map(r => r.id);
    const subs = await Subscription.find({ shopId: { $in: shopIds } }).lean();
    const subMap = subs.reduce((acc, sub) => {
       acc[sub.shopId] = sub.plan;
       return acc;
    }, {});

    const enhancedRows = rows.map(r => ({
      ...r,
      plan: subMap[r.id] || 'FREE'
    }));

    return success(res, enhancedRows);
  } catch (err) {
    console.error(err);
    return error(res, 'Error fetching shops', 500);
  }
};

export const approveShop = async (req, res) => {
  const { id } = req.params;
  
  try {
    await pool.execute(queries.updateShopStatus, [SHOP_STATUS.ACTIVE, id]);
    
    // Fetch shop details to sync to Mongo
    const [rows] = await pool.execute('SELECT * FROM shops WHERE id = ?', [id]);
    if (rows.length > 0) {
      syncShopToMongo(rows[0]);
    }

    return success(res, null, 200, 'Shop approved');
  } catch (err) {
    console.error(err);
    return error(res, 'Error approving shop', 500);
  }
};

export const rejectShop = async (req, res) => {
  const { id } = req.params;
  
  try {
    await pool.execute(queries.updateShopStatus, [SHOP_STATUS.REJECTED, id]);
    return success(res, null, 200, 'Shop rejected');
  } catch (err) {
    console.error(err);
    return error(res, 'Error rejecting shop', 500);
  }
};

export const listUsers = async (req, res) => {
  const { page = 1, limit = 50 } = req.query;
  const offset = (Math.max(1, parseInt(page)) - 1) * Math.min(100, parseInt(limit));
  const take = Math.min(100, parseInt(limit));

  try {
    const [rows] = await pool.execute(queries.getAllUsers + ' LIMIT ? OFFSET ?', [take, offset]);
    return success(res, rows);
  } catch (err) {
    console.error(err);
    return error(res, 'Error fetching users', 500);
  }
};

export const deactivateUser = async (req, res) => {
  const { id } = req.params;
  
  try {
    await pool.execute(queries.deactivateUser, [id]);
    return success(res, null, 200, 'User deactivated');
  } catch (err) {
    console.error(err);
    return error(res, 'Error deactivating user', 500);
  }
};

export const updateShopPlan = async (req, res) => {
  const { id } = req.params; // shopId
  const { plan } = req.body;
  if (!['FREE', 'PRO', 'ENTERPRISE'].includes(plan)) {
    return error(res, 'Invalid plan type', 400);
  }

  try {
    await Subscription.findOneAndUpdate(
      { shopId: id },
      { plan, status: 'active' },
      { upsert: true, new: true }
    );
    return success(res, null, 200, 'Plan updated successfully');
  } catch (err) {
    console.error(err);
    return error(res, 'Error updating subscription plan', 500);
  }
};

export const deleteShop = async (req, res) => {
  const { id } = req.params;
  
  try {
    // 1. Delete the shop from MySQL (cascades should handle related appointments, services, etc. based on schema)
    await pool.execute(queries.deleteShop, [id]);
    
    // 2. Delete the subscription from MongoDB
    await Subscription.deleteOne({ shopId: id });
    
    return success(res, null, 200, 'Shop and its subscription deleted successfully');
  } catch (err) {
    console.error(err);
    return error(res, 'Error deleting shop', 500);
  }
};
