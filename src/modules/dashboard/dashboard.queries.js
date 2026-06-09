export const qTodayCount = `
  SELECT COUNT(*) as count 
  FROM appointments 
  WHERE shop_id = ? AND status != 'CANCELLED' AND DATE(start_time) = CURRENT_DATE()
`;

export const qWeekCount = `
  SELECT COUNT(*) as count 
  FROM appointments 
  WHERE shop_id = ? AND status != 'CANCELLED' 
    AND YEARWEEK(start_time, 1) = YEARWEEK(CURRENT_DATE(), 1)
`;

export const qPendingRequests = `
  SELECT COUNT(*) as count 
  FROM appointments 
  WHERE shop_id = ? AND status = 'UPCOMING'
`;

export const qRevenueToday = `
  SELECT COALESCE(SUM(price_locked), 0) as total 
  FROM appointments 
  WHERE shop_id = ? AND status = 'COMPLETED' AND DATE(start_time) = CURRENT_DATE()
`;

export const qRevenueMonth = `
  SELECT COALESCE(SUM(price_locked), 0) as total 
  FROM appointments 
  WHERE shop_id = ? AND status = 'COMPLETED' 
    AND MONTH(start_time) = MONTH(CURRENT_DATE())
    AND YEAR(start_time) = YEAR(CURRENT_DATE())
`;

export const qUniqueClients = `
  SELECT COUNT(DISTINCT client_id) as count 
  FROM appointments 
  WHERE shop_id = ?
`;

export const qRecentAppointments = `
  SELECT a.id, u.full_name as client_name, s.name as service_name, a.start_time, a.status, a.price_locked
  FROM appointments a
  JOIN users u ON a.client_id = u.id
  JOIN services s ON a.service_id = s.id
  WHERE a.shop_id = ? AND a.start_time >= NOW() AND a.status = 'UPCOMING'
  ORDER BY a.start_time ASC
  LIMIT 5
`;

export const qTopServices = `
  SELECT s.name, COUNT(*) as count 
  FROM appointments a
  JOIN services s ON a.service_id = s.id 
  WHERE a.shop_id = ? AND a.status = 'COMPLETED'
  GROUP BY s.id
  ORDER BY count DESC
  LIMIT 5
`;

export const qShopStatus = `
  SELECT is_open FROM shops WHERE id = ?
`;
