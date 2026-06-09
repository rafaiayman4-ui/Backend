export const checkAppointmentForReview = `
  SELECT id, shop_id, status 
  FROM appointments 
  WHERE id = ? AND client_id = ?
`;

export const insertReview = `
  INSERT INTO reviews (id, appointment_id, shop_id, client_id, rating, comment)
  VALUES (?, ?, ?, ?, ?, ?)
`;

export const updateShopRating = `
  UPDATE shops 
  SET review_count = review_count + 1,
      rating = ((rating * review_count) + ?) / (review_count + 1)
  WHERE id = ?
`;

export const getShopReviews = `
  SELECT r.rating, r.comment, r.created_at, u.full_name as client_name, u.avatar_url
  FROM reviews r
  JOIN users u ON r.client_id = u.id
  WHERE r.shop_id = ?
  ORDER BY r.created_at DESC
`;
