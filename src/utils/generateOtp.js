import crypto from 'crypto';

export const generateOtp = () => {
  // Generate a random 6-digit number string
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  
  // Expiry set to 5 minutes from now
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
  
  return { code, expiresAt };
};
