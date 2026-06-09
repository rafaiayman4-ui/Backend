import pool from '../../config/db.js';
import { success, error } from '../../utils/response.js';
import * as queries from './favorites.queries.js';

export const listFavorites = async (req, res) => {
  try {
    const [rows] = await pool.execute(queries.getMyFavorites, [req.userId]);
    return success(res, rows);
  } catch (err) {
    console.error(err);
    return error(res, 'Error fetching favorites', 500);
  }
};

export const addFavorite = async (req, res) => {
  const { shopId } = req.params;
  
  try {
    await pool.execute(queries.addFavorite, [req.userId, shopId]);
    return success(res, null, 201, 'Added to favorites');
  } catch (err) {
    console.error(err);
    return error(res, 'Error adding favorite', 500);
  }
};

export const removeFavorite = async (req, res) => {
  const { shopId } = req.params;
  
  try {
    await pool.execute(queries.removeFavorite, [req.userId, shopId]);
    return success(res, null, 200, 'Removed from favorites');
  } catch (err) {
    console.error(err);
    return error(res, 'Error removing favorite', 500);
  }
};

export const checkFavorite = async (req, res) => {
  const { shopId } = req.params;
  try {
    const [rows] = await pool.execute(queries.checkFavorite, [req.userId, shopId]);
    return success(res, { isFavorited: rows.length > 0 });
  } catch (err) {
    console.error(err);
    return error(res, 'Error checking favorite', 500);
  }
};
