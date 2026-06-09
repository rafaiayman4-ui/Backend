import Stripe from 'stripe';
import { Subscription } from '../../models/subscription.model.js';
import { success, error } from '../../utils/response.js';

let stripeClient = null;
const getStripe = () => {
  if (stripeClient) return stripeClient;
  if (!process.env.STRIPE_SECRET_KEY) {
    console.warn('[WARN] STRIPE_SECRET_KEY is not set — subscriptions are disabled');
    return null;
  }
  stripeClient = new Stripe(process.env.STRIPE_SECRET_KEY);
  return stripeClient;
};

export const createCheckoutSession = async (req, res) => {
  const { plan } = req.body; // 'PRO' or 'ENTERPRISE'
  const shopId = req.shopId;

  if (!shopId) return error(res, 'Only shop owners can subscribe', 403);

  const stripe = getStripe();
  if (!stripe) return error(res, 'Subscriptions are not configured on this server.', 503);

  const priceId = plan === 'PRO' ? process.env.STRIPE_PRO_PRICE_ID : process.env.STRIPE_ENTERPRISE_PRICE_ID;

  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      payment_method_types: ['card'],
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${process.env.FRONTEND_URL}/settings?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.FRONTEND_URL}/settings`,
      metadata: { shopId },
    });

    return success(res, { url: session.url });
  } catch (err) {
    console.error(err);
    return error(res, 'Error creating checkout session', 500);
  }
};

export const handleWebhook = async (req, res) => {
  const stripe = getStripe();
  if (!stripe) return res.status(503).send('Stripe not configured');

  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  const session = event.data.object;

  switch (event.type) {
    case 'checkout.session.completed':
      if (session.mode === 'subscription') {
        const { shopId } = session.metadata;
        await Subscription.findOneAndUpdate(
          { shopId },
          {
            stripeCustomerId: session.customer,
            stripeSubscriptionId: session.subscription,
            plan: session.metadata.plan || 'PRO',
            status: 'active',
          },
          { upsert: true }
        );
      }
      break;
    case 'customer.subscription.deleted':
      await Subscription.findOneAndUpdate(
        { stripeSubscriptionId: session.id },
        { status: 'canceled', plan: 'FREE' }
      );
      break;
    // Add more cases as needed
  }

  res.json({ received: true });
};
