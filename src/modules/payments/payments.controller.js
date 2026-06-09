import Stripe from 'stripe';
import { success, error } from '../../utils/response.js';

let stripeClient = null;
const getStripe = () => {
  if (stripeClient) return stripeClient;
  if (!process.env.STRIPE_SECRET_KEY) {
    console.warn('[WARN] STRIPE_SECRET_KEY is not set — payments are disabled');
    return null;
  }
  stripeClient = new Stripe(process.env.STRIPE_SECRET_KEY);
  return stripeClient;
};

export const createPaymentIntent = async (req, res) => {
  const { amount, currency = 'eur' } = req.body;

  if (!amount) {
    return error(res, 'Amount is required', 400);
  }

  const stripe = getStripe();
  if (!stripe) {
    return error(res, 'Payments are not configured on this server.', 503);
  }

  try {
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100),
      currency,
      automatic_payment_methods: { enabled: true },
    });

    return success(res, { clientSecret: paymentIntent.client_secret });
  } catch (err) {
    console.error('Stripe error:', err);
    return error(res, 'Payment processing failed. Please try again.', 500);
  }
};
