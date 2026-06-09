// Usage: router.get('/dashboard', protect, requireRole('SHOP_OWNER', 'BARBER'), controller)

export const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Not authenticated' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: `Access denied. Required: ${allowedRoles.join(' or ')}`,
      });
    }

    next();
  };
};

export const isSaasOwner  = requireRole('SAAS_OWNER');
export const isShopOwner  = requireRole('SHOP_OWNER');
export const isBarberOrUp = requireRole('SHOP_OWNER', 'BARBER');
export const isAnyStaff   = requireRole('SAAS_OWNER', 'SHOP_OWNER', 'BARBER');
