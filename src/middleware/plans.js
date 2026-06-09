import { Subscription } from '../models/subscription.model.js';
import { error } from '../utils/response.js';

/**
 * Middleware to restrict access based on the shop's subscription plan.
 * @param {Array<string>} allowedPlans - e.g. ['PRO', 'ENTERPRISE']
 */
export const requirePlan = (allowedPlans) => {
  return async (req, res, next) => {
    // Admins bypass plan checks
    if (req.userRole === 'ADMIN') return next();
    
    if (!req.shopId) {
      return error(res, 'No shop associated with this account', 403);
    }

    try {
      const subscription = await Subscription.findOne({ shopId: req.shopId });
      
      const currentPlan = subscription ? subscription.plan : 'FREE';
      
      if (!allowedPlans.includes(currentPlan)) {
        return error(res, `This feature requires a ${allowedPlans.join(' or ')} plan. Current plan: ${currentPlan}`, 402);
      }
      
      next();
    } catch (err) {
      console.error('Plan check error:', err);
      return error(res, 'Error verifying subscription plan', 500);
    }
  };
};
