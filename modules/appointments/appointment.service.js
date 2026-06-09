import mongoose    from 'mongoose';
import { addMinutes, parseISO } from 'date-fns';
import Appointment from '../../models/Appointment.model.js';
import Service     from '../../models/Service.model.js';

export const createAppointment = async ({ shopId, barberId, serviceId, clientId, startTime }) => {

  const session = await mongoose.startSession();

  try {
    let newAppointment;

    await session.withTransaction(async () => {

      // ── Re-validate slot availability inside the transaction ─────────────
      // This is the race condition guard — both requests enter here,
      // only one gets past the conflict check
      const requestedStart = parseISO(startTime); // ISO string from client
      const service = await Service.findOne({ _id: serviceId, shopId }).session(session).lean();

      if (!service) throw new Error('Service not found');

      const requestedEnd = addMinutes(requestedStart, service.durationMinutes + service.bufferMinutes);

      // Check for any overlapping appointment — inside transaction with session
      const conflict = await Appointment.findOne({
        shopId,
        barberId,
        status:    { $nin: ['cancelled', 'no_show'] },
        startTime: { $lt: requestedEnd   },
        endTime:   { $gt: requestedStart },
      }).session(session); // ← session is the lock

      if (conflict) {
        const err = new Error('This time slot was just booked. Please choose another.');
        err.statusCode = 409;
        throw err;
      }

      // ── Slot is free — create appointment ────────────────────────────────
      // Note: Payment setup synchronous "pay at shop", status starts 'unpaid' 
      const [created] = await Appointment.create(
        [{
          shopId,
          barberId,
          clientId,
          serviceId,
          startTime:   requestedStart,
          endTime:     requestedEnd,
          status:      'confirmed',
          pricePaid:   service.price,
          paymentStatus: 'unpaid',
        }],
        { session } // Must pass session to create() for transaction coverage
      );

      newAppointment = created;
    });

    // ── Fully synchronous module - transaction finished successfully 
    
    return newAppointment;

  } finally {
    await session.endSession();
  }
};
