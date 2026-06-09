import mongoose from 'mongoose';

const subscriptionSchema = new mongoose.Schema({
  shopId: { type: String, required: true, unique: true },
  stripeCustomerId: String,
  stripeSubscriptionId: String,
  plan: { type: String, enum: ['FREE', 'PRO', 'ENTERPRISE'], default: 'FREE' },
  status: { type: String, enum: ['active', 'past_due', 'canceled', 'incomplete'], default: 'active' },
  currentPeriodEnd: Date,
  cancelAtPeriodEnd: { type: Boolean, default: false }
}, { timestamps: true });

export const Subscription = mongoose.model('Subscription', subscriptionSchema);
