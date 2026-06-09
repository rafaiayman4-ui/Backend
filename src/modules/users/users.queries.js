export const getUserById = `
  SELECT id, email, full_name, phone_number, role, avatar_url, settings, is_verified, created_at 
  FROM users 
  WHERE id = ?
`;

export const getPasswordHash = `
  SELECT password_hash FROM users WHERE id = ?
`;

export const updateProfile = `
  UPDATE users 
  SET full_name = ?, phone_number = ?, avatar_url = ? 
  WHERE id = ?
`;

export const updatePassword = `
  UPDATE users 
  SET password_hash = ? 
  WHERE id = ?
`;
export const updateSettings = `
  UPDATE users 
  SET settings = ? 
  WHERE id = ?
`;
