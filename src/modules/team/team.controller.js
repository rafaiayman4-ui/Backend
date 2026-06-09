import { v4 as uuidv4 } from 'uuid';
import pool from '../../config/db.js';
import { success, error } from '../../utils/response.js';

// Get team members for a shop
export const getTeam = async (req, res) => {
  if (!req.shopId) return error(res, 'No shop associated with account', 400);

  try {
    // We want the shop owner + all shop_staff
    const sql = `
      SELECT 'OWNER' as role, u.id, u.full_name, u.email, u.avatar_url, NULL as staff_id
      FROM shops s
      JOIN users u ON s.owner_id = u.id
      WHERE s.id = ?

      UNION ALL

      SELECT ss.role, NULL as id, ss.name as full_name, NULL as email, ss.avatar_url, ss.id as staff_id
      FROM shop_staff ss
      WHERE ss.shop_id = ?
    `;

    const [rows] = await pool.execute(sql, [req.shopId, req.shopId]);
    return success(res, rows);
  } catch (err) {
    console.error(err);
    return error(res, 'Error fetching team', 500);
  }
};

// Add a simple staff profile by name
export const addStaff = async (req, res) => {
  if (!req.shopId) return error(res, 'No shop associated with account', 400);
  
  const { name, role = 'BARBER' } = req.body;
  if (!name) return error(res, 'Name is required', 400);

  try {
    const staffId = uuidv4();
    await pool.execute(
      'INSERT INTO shop_staff (id, shop_id, name, role) VALUES (?, ?, ?, ?)',
      [staffId, req.shopId, name, role]
    );

    return success(res, { staffId }, 201, 'Staff profile added successfully');
  } catch (err) {
    console.error(err);
    return error(res, 'Error adding staff profile', 500);
  }
};

// Remove a staff member
export const removeStaff = async (req, res) => {
  if (!req.shopId) return error(res, 'No shop associated with account', 400);
  
  const { staffId } = req.params;

  try {
    // We optionally could check if the user we are removing has future appointments
    await pool.execute('DELETE FROM shop_staff WHERE id = ? AND shop_id = ?', [staffId, req.shopId]);
    return success(res, null, 200, 'Staff removed successfully');
  } catch (err) {
    console.error(err);
    return error(res, 'Error removing staff', 500);
  }
};
