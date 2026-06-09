export const getServiceDetails = `
  SELECT ser.price, ser.duration_minutes, s.name as shop_name 
  FROM services ser
  JOIN shops s ON ser.shop_id = s.id
  WHERE ser.id = ? AND ser.shop_id = ? AND ser.is_active = TRUE
`;

export const insertAppointment = `
  INSERT INTO appointments (id, client_id, shop_id, service_id, start_time, end_time, price_locked, status)
  VALUES (?, ?, ?, ?, ?, ?, ?, 'UPCOMING')
`;

export const getClientAppointments = `
  SELECT a.id, a.shop_id, s.name as shop_name, ser.name as service_name, 
         a.start_time, a.end_time, a.status, a.price_locked
  FROM appointments a
  JOIN shops s ON a.shop_id = s.id
  JOIN services ser ON a.service_id = ser.id
  WHERE a.client_id = ?
  ORDER BY a.start_time DESC
`;

export const getShopAppointmentsDate = `
  SELECT a.id, a.client_id, u.full_name as client_name, u.phone_number as client_phone, 
         ser.name as service_name, a.start_time, a.end_time, a.status, a.price_locked
  FROM appointments a
  JOIN users u ON a.client_id = u.id
  JOIN services ser ON a.service_id = ser.id
  WHERE a.shop_id = ? AND DATE(a.start_time) = ?
  ORDER BY a.start_time ASC
`;

export const getAppointmentById = `
  SELECT a.*, s.name as shop_name, ser.name as service_name, 
         u.full_name as client_name, u.phone_number as client_phone
  FROM appointments a
  JOIN shops s ON a.shop_id = s.id
  JOIN services ser ON a.service_id = ser.id
  JOIN users u ON a.client_id = u.id
  WHERE a.id = ?
`;

export const updateAppointmentStatus = `
  UPDATE appointments 
  SET status = ? 
  WHERE id = ?
`;
