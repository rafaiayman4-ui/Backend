import mongoose from 'mongoose';

const shopSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  name: String,
  ownerId: String,
  status: { type: String, enum: ['PENDING', 'ACTIVE', 'REJECTED'] },
  createdAt: { type: Date, default: Date.now }
});

export const Shop = mongoose.model('Shop', shopSchema);

const appointmentSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  shopId: String,
  clientId: String,
  price: Number,
  status: { type: String, enum: ['UPCOMING', 'COMPLETED', 'CANCELLED'] },
  createdAt: { type: Date, default: Date.now },
  startTime: Date
});

export const Appointment = mongoose.model('Appointment', appointmentSchema);
