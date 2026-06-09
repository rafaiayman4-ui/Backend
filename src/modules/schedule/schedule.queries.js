export const getOperatingHours = `
  SELECT id, day_of_week, is_closed, open_time, close_time 
  FROM shop_operating_hours 
  WHERE shop_id = ? 
  ORDER BY day_of_week ASC
`;

export const upsertOperatingHours = `
  INSERT INTO shop_operating_hours (id, shop_id, day_of_week, is_closed, open_time, close_time)
  VALUES (?, ?, ?, ?, ?, ?)
  ON DUPLICATE KEY UPDATE 
    is_closed = VALUES(is_closed),
    open_time = VALUES(open_time),
    close_time = VALUES(close_time)
`;

export const getCalendarAppointments = `
  SELECT id, client_id, service_id, start_time, end_time, status, price_locked 
  FROM appointments 
  WHERE shop_id = ? 
    AND DATE(start_time) >= ? 
    AND DATE(start_time) <= ?
  ORDER BY start_time ASC
`;
