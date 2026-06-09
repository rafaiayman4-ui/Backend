export const insertOtp = `
  INSERT INTO otp_codes (id, phone_number, code, expires_at)
  VALUES (?, ?, ?, ?)
`;

export const getValidOtp = `
  SELECT * FROM otp_codes 
  WHERE phone_number = ? AND code = ? AND used = FALSE AND expires_at > NOW()
  ORDER BY created_at DESC LIMIT 1
`;

export const markOtpUsed = `
  UPDATE otp_codes SET used = TRUE WHERE id = ?
`;

export const getUserByEmail = `
  SELECT * FROM users WHERE email = ?
`;

export const insertUser = `
  INSERT INTO users (id, email, password_hash, full_name, phone_number, role, is_verified)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`;

export const insertShop = `
  INSERT INTO shops (id, owner_id, name, bio, city, district, chairs, specialties, status)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
`;
