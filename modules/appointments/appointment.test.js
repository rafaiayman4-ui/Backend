import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import Barber from '../../models/Barber.model.js';
import Shop from '../../models/Shop.model.js';
import Service from '../../models/Service.model.js';
import Appointment from '../../models/Appointment.model.js';
import { createAppointment } from './appointment.service.js';
import { startOfDay, addDays, format } from 'date-fns';

describe('Appointment Booking Mutation', async () => {
    let mongoServer;
    let shopId, barberId, serviceId;
    const clientId = new mongoose.Types.ObjectId();

    before(async () => {
        mongoServer = await MongoMemoryServer.create();
        await mongoose.connect(mongoServer.getUri());

        const shop = await Shop.create({
            name: 'Test Shop 2',
            ownerEmail: 'test2@shop.com',
            timezone: 'UTC'
        });
        shopId = shop._id;

        const service = await Service.create({
            shopId,
            name: 'Shave',
            price: 20,
            durationMinutes: 45,
            bufferMinutes: 0
        });
        serviceId = service._id;

        const barber = await Barber.create({
            shopId,
            userId: new mongoose.Types.ObjectId(),
            isActive: true,
            schedule: [],
            dayOffRequests: []
        });
        barberId = barber._id;
    });

    after(async () => {
        await mongoose.disconnect();
        await mongoServer.stop();
    });

    it('creates an appointment successfully', async () => {
        const startTime = '2030-01-01T10:00:00Z'; // Far future
        const appt = await createAppointment({
            shopId, barberId, serviceId, clientId, startTime
        });

        assert.equal(appt.status, 'confirmed');
        assert.equal(appt.paymentStatus, 'unpaid');
        assert.equal(appt.pricePaid, 20);
        
        // Assert ending time is 45 mins later
        assert.equal(new Date(appt.endTime).getTime() - new Date(appt.startTime).getTime(), 45 * 60 * 1000);
    });

    it('prevents double-booking via transactions and returns 409 Conflict', async () => {
        const startTime = '2030-01-01T10:15:00Z'; // Overlaps the previous appointment (10:00-10:45)

        try {
            await createAppointment({
                shopId, barberId, serviceId, clientId, startTime
            });
            assert.fail('Should have thrown 409 Error for double booking');
        } catch (e) {
            assert.equal(e.statusCode, 409);
            assert.match(e.message, /booked/);
        }
    });
});
