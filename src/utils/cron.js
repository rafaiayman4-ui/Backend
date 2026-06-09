import cron from 'node-cron';
import pool from '../config/db.js';
import { sendNotification } from './notifications.js';

export const initCron = () => {
  // Run every hour at minute 0
  cron.schedule('0 * * * *', async () => {
    console.log('Running 24h reminder cron job...');
    
    try {
      // Find appointments starting in exactly 24 hours (+/- 30 mins window)
      // Logic: start_time is between (NOW + 23.5h) and (NOW + 24.5h)
      const [reminders] = await pool.execute(`
        SELECT a.id, a.client_id, a.start_time, s.name as shop_name
        FROM appointments a
        JOIN shops s ON a.shop_id = s.id
        WHERE a.status = 'UPCOMING'
        AND a.start_time BETWEEN DATE_ADD(NOW(), INTERVAL 23 HOUR) AND DATE_ADD(NOW(), INTERVAL 25 HOUR)
        AND a.id NOT IN (SELECT appointment_id FROM sent_reminders WHERE type = '24H')
      `);

      for (const appt of reminders) {
        await sendNotification(appt.client_id, {
          title: 'Rappel : Rendez-vous demain !',
          body: `N'oubliez pas votre séance chez ${appt.shop_name} demain à ${new Date(appt.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`,
          data: { appointmentId: appt.id }
        });

        // Track that we sent it to avoid duplicates
        await pool.execute('INSERT INTO sent_reminders (appointment_id, type) VALUES (?, ?)', [appt.id, '24H']);
      }

      // Cleanup expired appointment locks (> 15 mins to be safe)
      await pool.execute('DELETE FROM appointment_locks WHERE locked_at < DATE_SUB(NOW(), INTERVAL 15 MINUTE)');
      console.log('Cleaned up expired appointment locks.');
    } catch (err) {
      if (err.code === 'ECONNREFUSED') {
        console.warn('Cron job skipped: MySQL is not reachable. Ensure the database is running.');
      } else {
        console.error('Cron job error:', err);
      }
    }
  });
};
