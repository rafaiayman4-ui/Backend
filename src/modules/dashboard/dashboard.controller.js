import pool from '../../config/db.js';
import { success, error } from '../../utils/response.js';
import * as queries from './dashboard.queries.js';

export const getDashboardAnalytics = async (req, res) => {
  if (!req.shopId) return error(res, 'No shop associated with account', 400);

  const sId = req.shopId;

  try {
    const promises = [
      pool.execute(queries.qTodayCount, [sId]),
      pool.execute(queries.qWeekCount, [sId]),
      pool.execute(queries.qPendingRequests, [sId]), // using upcoming as pending
      pool.execute(queries.qRevenueToday, [sId]),
      pool.execute(queries.qRevenueMonth, [sId]),
      pool.execute(queries.qUniqueClients, [sId]),
      pool.execute(queries.qRecentAppointments, [sId]),
      pool.execute(queries.qTopServices, [sId]),
      pool.execute(queries.qShopStatus, [sId])
    ];

    const results = await Promise.all(promises);

    // Unpack results
    const todayCount = results[0][0][0].count;
    const weekCount = results[1][0][0].count;
    const pendingRequests = results[2][0][0].count;
    const revenueToday = results[3][0][0].total;
    const revenueMonth = results[4][0][0].total;
    const uniqueClients = results[5][0][0].count;
    const recentAppointments = results[6][0];
    const topServices = results[7][0];
    const isOpen = Boolean(results[8][0][0]?.is_open);

    const dashboardData = {
      todayCount,
      weekCount,
      pendingRequests,
      revenueToday: Number(revenueToday),
      revenueMonth: Number(revenueMonth),
      uniqueClients,
      recentAppointments,
      topServices,
      isOpen
    };

    return success(res, dashboardData);
  } catch (err) {
    console.error(err);
    return error(res, 'Error fetching dashboard data', 500);
  }
};
