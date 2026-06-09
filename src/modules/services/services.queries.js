export const getMyShopServices = `
  SELECT * FROM services WHERE shop_id = ? AND is_active = TRUE
`;

export const insertService = `
  INSERT INTO services (id, shop_id, name, price, duration_minutes, is_active)
  VALUES (?, ?, ?, ?, ?, TRUE)
`;

export const updateService = `
  UPDATE services 
  SET name = ?, price = ?, duration_minutes = ?
  WHERE id = ? AND shop_id = ?
`;

export const deleteService = `
  UPDATE services 
  SET is_active = FALSE 
  WHERE id = ? AND shop_id = ?
`;
