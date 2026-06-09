import { Shop, Appointment } from '../models/analytics.model.js';

/**
 * Syncs a new appointment to MongoDB for analytics.
 */
export const syncAppointmentToMongo = async (appt) => {
  try {
    await Appointment.findOneAndUpdate(
      { id: appt.id },
      {
        id: appt.id,
        shopId: appt.shop_id,
        clientId: appt.client_id,
        price: appt.price,
        status: appt.status,
        startTime: appt.start_time,
        createdAt: appt.created_at || new Date()
      },
      { upsert: true }
    );
  } catch (err) {
    console.error('Failed to sync appointment to MongoDB:', err);
  }
};

/**
 * Syncs a new shop to MongoDB for analytics.
 */
export const syncShopToMongo = async (shop) => {
  try {
    await Shop.findOneAndUpdate(
      { id: shop.id },
      {
        id: shop.id,
        name: shop.name,
        ownerId: shop.owner_id,
        status: shop.status,
        createdAt: shop.created_at || new Date()
      },
      { upsert: true }
    );
  } catch (err) {
    console.error('Failed to sync shop to MongoDB:', err);
  }
};
