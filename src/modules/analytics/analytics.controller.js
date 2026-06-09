import { Shop, Appointment } from '../../models/analytics.model.js';
import { success, error } from '../../utils/response.js';

export const getShopGrowth = async (req, res) => {
  try {
    const growth = await Shop.aggregate([
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
          count: { $sum: 1 }
        }
      },
      { $sort: { "_id": 1 } },
      {
        $project: {
          month: "$_id",
          count: 1,
          _id: 0
        }
      }
    ]);
    return success(res, growth);
  } catch (err) {
    console.error(err);
    return error(res, 'Error fetching shop growth', 500);
  }
};

export const getRevenueAnalytics = async (req, res) => {
  try {
    const revenue = await Appointment.aggregate([
      { $match: { status: 'COMPLETED' } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m", date: "$startTime" } },
          totalRevenue: { $sum: "$price" }
        }
      },
      { $sort: { "_id": 1 } },
      {
        $project: {
          month: "$_id",
          revenue: "$totalRevenue",
          _id: 0
        }
      }
    ]);
    return success(res, revenue);
  } catch (err) {
    console.error(err);
    return error(res, 'Error fetching revenue analytics', 500);
  }
};
