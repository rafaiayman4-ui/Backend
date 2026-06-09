export const getShopsByStatus = `
  SELECT s.*, u.full_name as owner_name, u.email as owner_email, u.phone_number as owner_phone
  FROM shops s
  JOIN users u ON u.id = s.owner_id
  WHERE s.status = ?
  ORDER BY s.created_at DESC
`;

export const getAllShops = `
  SELECT s.*, u.full_name as owner_name, u.email as owner_email, u.phone_number as owner_phone
  FROM shops s
  JOIN users u ON u.id = s.owner_id
  ORDER BY s.created_at DESC
`;

export const updateShopStatus = `
  UPDATE shops SET status = ? WHERE id = ?
`;

export const getAllUsers = `
  SELECT id, email, full_name, role, is_verified, created_at 
  FROM users
`;

export const deactivateUser = `
  UPDATE users SET is_verified = FALSE WHERE id = ?
`;

export const deleteShop = `
  DELETE FROM shops WHERE id = ?
`;
