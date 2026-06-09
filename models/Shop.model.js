import mongoose from 'mongoose';

const shopSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  subdomain: {
    type: String,
    unique: true
  },
  ownerEmail: {
    type: String,
    required: true
  },
  subscriptionStatus: {
    type: String,
    enum: ['Active', 'Suspended', 'Trial'],
    default: 'Trial'
  },
  currency: {
    type: String,
    default: 'USD'
  },
  timezone: {
    type: String,
    default: 'UTC'
  }
}, { timestamps: true });

export default mongoose.model('Shop', shopSchema);
