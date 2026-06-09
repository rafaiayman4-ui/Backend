export const getOperatingDay = `
  SELECT is_closed, open_time, close_time 
  FROM shop_operating_hours 
  WHERE shop_id = ? AND day_of_week = ?
`;

export const getServiceDuration = `
  SELECT duration_minutes 
  FROM services 
  WHERE id = ? AND shop_id = ? AND is_active = TRUE
`;

export const getDayAppointments = `
  SELECT start_time, end_time 
  FROM appointments 
  WHERE shop_id = ? 
    AND status != 'CANCELLED' 
    AND DATE(start_time) = ?
`;

export const getShopChairs = `
  SELECT chairs 
  FROM shops 
  WHERE id = ? AND status = 'ACTIVE'
`;
