export const getMyFavorites = `
  SELECT s.id, s.name, s.city, s.district, s.rating, s.review_count, s.image_url
  FROM favorites f
  JOIN shops s ON f.shop_id = s.id
  WHERE f.client_id = ? AND s.status = 'ACTIVE'
  ORDER BY f.created_at DESC
`;

export const addFavorite = `
  INSERT IGNORE INTO favorites (client_id, shop_id)
  VALUES (?, ?)
`;

export const removeFavorite = `
  DELETE FROM favorites
  WHERE client_id = ? AND shop_id = ?
`;

export const checkFavorite = `
  SELECT 1 FROM favorites
  WHERE client_id = ? AND shop_id = ?
  LIMIT 1
`;
