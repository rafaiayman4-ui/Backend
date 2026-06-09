import mongoose from 'mongoose';

const barberSchema = new mongoose.Schema({
  shopId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Shop',
    required: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  schedule: [{
    dayOfWeek: { type: Number, min: 0, max: 6 }, // 0 (Sun) - 6 (Sat)
    isWorking: { type: Boolean, default: true },
    startTime: { type: String, default: '09:00' }, // HH:mm
    endTime: { type: String, default: '17:00' } // HH:mm
  }],
  dayOffRequests: [{
    date: { type: Date, required: true },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' }
  }]
}, { timestamps: true });

export default mongoose.model('Barber', barberSchema);
