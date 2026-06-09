export const getActiveShops = `
  SELECT
    s.id, s.name, s.bio, s.city, s.district, s.chairs, s.rating, s.review_count,
    COALESCE(s.image_url, (
      SELECT si.url FROM shop_images si
      WHERE si.shop_id = s.id
      ORDER BY si.is_cover DESC, si.position ASC, si.created_at ASC
      LIMIT 1
    )) AS image_url,
    s.specialties, s.is_open
  FROM shops s
  WHERE s.status = 'ACTIVE'
`;

// Build dynamically in JS for city/query filters

export const getShopById = `
  SELECT s.id, s.owner_id, s.name, s.bio, s.city, s.district, s.chairs, s.rating, s.review_count,
    COALESCE(s.image_url, (
      SELECT si.url FROM shop_images si
      WHERE si.shop_id = s.id
      ORDER BY si.is_cover DESC, si.position ASC, si.created_at ASC
      LIMIT 1
    )) AS image_url,
    s.specialties, s.is_open
  FROM shops s
  WHERE s.id = ? AND s.status = 'ACTIVE'
`;

export const getShopServices = `
  SELECT id, name, price, duration_minutes 
  FROM services 
  WHERE shop_id = ? AND is_active = TRUE
`;

export const getMyShop = `
  SELECT * FROM shops WHERE owner_id = ?
`;

export const updateMyShop = `
  UPDATE shops 
  SET name = ?, bio = ?, city = ?, district = ?, chairs = ?, specialties = ?, image_url = ?
  WHERE id = ? AND owner_id = ?
`;

export const toggleShopOpen = `
  UPDATE shops SET is_open = ? WHERE id = ? AND owner_id = ?
`;

export const insertShopImage = `
  INSERT INTO shop_images (id, shop_id, url, position, is_cover)
  VALUES (?, ?, ?, ?, ?)
`;

export const listShopImages = `
  SELECT id, shop_id, url, position, is_cover, created_at
  FROM shop_images
  WHERE shop_id = ?
  ORDER BY is_cover DESC, position ASC, created_at ASC
`;

export const getShopImageById = `
  SELECT si.id, si.shop_id, si.url
  FROM shop_images si
  JOIN shops s ON s.id = si.shop_id
  WHERE si.id = ? AND s.owner_id = ?
`;

export const deleteShopImage = `
  DELETE FROM shop_images WHERE id = ? AND shop_id = ?
`;

export const verifyShopOwner = `
  SELECT id FROM shops WHERE id = ? AND owner_id = ? LIMIT 1
`;

export const countShopImages = `
  SELECT COUNT(*) AS cnt FROM shop_images WHERE shop_id = ?
`;
