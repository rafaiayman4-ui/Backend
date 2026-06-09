import pool from '../../config/db.js';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { success, error } from '../../utils/response.js';
import * as queries from './shops.queries.js';
import { getImageUrl } from '../../utils/image.js';
import { UPLOAD_DIR } from '../../middleware/upload.js';

export const listShops = async (req, res) => {
  const { city, query } = req.query;

  try {
    let sql = queries.getActiveShops;
    const params = [];

    if (city) {
      sql += ' AND city = ?';
      params.push(city);
    }
    
    if (query) {
      sql += ' AND (name LIKE ? OR district LIKE ? OR city LIKE ?)';
      const wildcard = `%${query}%`;
      params.push(wildcard, wildcard, wildcard);
    }

    const [rows] = await pool.execute(sql, params);
    
    // Parse JSON for specialties if it comes back as string from mysql
    const parsedRows = rows.map(r => {
      let specialties = r.specialties;
      if (typeof specialties === 'string') {
        try { specialties = JSON.parse(specialties); } catch { specialties = []; }
      }
      return { ...r, is_open: Boolean(r.is_open), image_url: getImageUrl(r.image_url, 'shop'), specialties };
    });

    return success(res, parsedRows);
  } catch (err) {
    console.error(err);
    return error(res, 'Error listing shops', 500);
  }
};

export const getShopDetail = async (req, res) => {
  const { id } = req.params;

  try {
    const [shopRows] = await pool.execute(queries.getShopById, [id]);
    if (shopRows.length === 0) return error(res, 'Shop not found or not active', 404);

    const shop = shopRows[0];
    if (typeof shop.specialties === 'string') {
      try { shop.specialties = JSON.parse(shop.specialties); } catch { shop.specialties = []; }
    }

    const [serviceRows] = await pool.execute(queries.getShopServices, [id]);
    const [imageRows] = await pool.execute(queries.listShopImages, [id]);

    return success(res, {
      ...shop,
      image_url: getImageUrl(shop.image_url, 'shop'),
      images: imageRows,
      services: serviceRows.map(s => ({ ...s, image_url: getImageUrl(s.image_url, 'service') }))
    });
  } catch (err) {
    console.error(err);
    return error(res, 'Error fetching shop details', 500);
  }
};

export const getMyShop = async (req, res) => {
  try {
    const [rows] = await pool.execute(queries.getMyShop, [req.userId]);
    if (rows.length === 0) return error(res, 'You do not own a shop', 404);
    
    const shop = rows[0];
    if (typeof shop.specialties === 'string') {
      try { shop.specialties = JSON.parse(shop.specialties); } catch { shop.specialties = []; }
    }
    
    return success(res, shop);
  } catch (err) {
    console.error(err);
    return error(res, 'Error fetching your shop', 500);
  }
};

export const updateMyShop = async (req, res) => {
  const { name, bio, city, district, chairs, specialties, imageUrl } = req.body;
  if (!name) return error(res, 'Shop name is required');
  if (!req.shopId) return error(res, 'No shop associated with your account', 400);

  try {
    await pool.execute(queries.updateMyShop, [
      name,
      bio || null,
      city || null,
      district || null,
      chairs || 1,
      JSON.stringify(specialties || []),
      imageUrl || null,
      req.shopId,
      req.userId
    ]);

    return success(res, null, 200, 'Shop updated successfully');
  } catch (err) {
    console.error(err);
    return error(res, 'Error updating shop', 500);
  }
};

const toRelativeUrl = (absPath) => {
  const rel = path.relative(UPLOAD_DIR, absPath).split(path.sep).join('/');
  return `/uploads/${rel}`;
};

export const uploadShopImages = async (req, res) => {
  if (!req.shopId) return error(res, 'No shop associated with account', 400);
  const files = req.files || [];
  if (files.length === 0) return error(res, 'No files uploaded', 400);

  try {
    const [countRows] = await pool.execute(queries.countShopImages, [req.shopId]);
    const existing = countRows[0]?.cnt ?? 0;
    const MAX_IMAGES = 12;
    if (existing + files.length > MAX_IMAGES) {
      // remove freshly written files since we won't keep them
      for (const f of files) { try { fs.unlinkSync(f.path); } catch {} }
      return error(res, `Limit ${MAX_IMAGES} images per shop`, 400);
    }

    const inserted = [];
    let pos = existing;
    for (const f of files) {
      const id = crypto.randomUUID();
      const url = toRelativeUrl(f.path);
      const isCover = existing === 0 && pos === 0;
      await pool.execute(queries.insertShopImage, [id, req.shopId, url, pos, isCover ? 1 : 0]);
      if (isCover) {
        // Sync legacy single-image column
        await pool.execute(`UPDATE shops SET image_url = ? WHERE id = ?`, [url, req.shopId]);
      }
      inserted.push({ id, url, position: pos, is_cover: isCover });
      pos += 1;
    }

    return success(res, { images: inserted }, 201, 'Images uploaded');
  } catch (err) {
    console.error(err);
    for (const f of files) { try { fs.unlinkSync(f.path); } catch {} }
    return error(res, 'Error uploading images', 500);
  }
};

export const listMyShopImages = async (req, res) => {
  if (!req.shopId) return error(res, 'No shop associated with account', 400);
  try {
    const [rows] = await pool.execute(queries.listShopImages, [req.shopId]);
    return success(res, rows);
  } catch (err) {
    console.error(err);
    return error(res, 'Error listing images', 500);
  }
};

export const listPublicShopImages = async (req, res) => {
  const { id } = req.params;
  try {
    const [rows] = await pool.execute(queries.listShopImages, [id]);
    return success(res, rows);
  } catch (err) {
    console.error(err);
    return error(res, 'Error listing images', 500);
  }
};

export const deleteShopImage = async (req, res) => {
  const { imageId } = req.params;
  try {
    const [rows] = await pool.execute(queries.getShopImageById, [imageId, req.userId]);
    if (rows.length === 0) return error(res, 'Image not found', 404);
    const img = rows[0];

    await pool.execute(queries.deleteShopImage, [imageId, img.shop_id]);

    if (img.url && img.url.startsWith('/uploads/')) {
      const abs = path.join(UPLOAD_DIR, img.url.replace(/^\/uploads\//, ''));
      try { fs.unlinkSync(abs); } catch {}
    }

    return success(res, null, 200, 'Image deleted');
  } catch (err) {
    console.error(err);
    return error(res, 'Error deleting image', 500);
  }
};

export const toggleShopStatus = async (req, res) => {
  const { isOpen } = req.body;
  if (isOpen === undefined) return error(res, 'isOpen state is required');
  if (!req.shopId) return error(res, 'No shop associated with account', 400);

  try {
    await pool.execute(queries.toggleShopOpen, [
      isOpen ? 1 : 0,
      req.shopId,
      req.userId
    ]);
    return success(res, null, 200, `Salon ${isOpen ? 'ouvert' : 'fermé'}`);
  } catch (err) {
    console.error(err);
    return error(res, 'Error toggling salon status', 500);
  }
};
