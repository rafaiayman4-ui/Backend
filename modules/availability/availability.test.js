import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import Barber from '../../models/Barber.model.js';
import Shop from '../../models/Shop.model.js';
import Service from '../../models/Service.model.js';
import Appointment from '../../models/Appointment.model.js';
import { getAvailableSlots } from './availability.service.js';
import { startOfDay, addDays, format } from 'date-fns';

describe('Availability Engine', async () => {
    let mongoServer;
    let shopId, barberId, serviceId;
    
    // Use tomorrow to avoid "past date" checks
    const targetDateObj = addDays(startOfDay(new Date()), 1);
    const targetDate = format(targetDateObj, 'yyyy-MM-dd');
    const targetDayOfWeek = targetDateObj.getDay();

    before(async () => {
        mongoServer = await MongoMemoryServer.create();
        await mongoose.connect(mongoServer.getUri());

        const shop = await Shop.create({
            name: 'Test Shop',
            ownerEmail: 'test@shop.com',
            timezone: 'UTC'
        });
        shopId = shop._id;

        const service = await Service.create({
            shopId,
            name: 'Haircut',
            price: 30,
            durationMinutes: 30,
            bufferMinutes: 15
        });
        serviceId = service._id;

        const barber = await Barber.create({
            shopId,
            userId: new mongoose.Types.ObjectId(), // mock user
            isActive: true,
            schedule: [
                { dayOfWeek: targetDayOfWeek, isWorking: true, startTime: '09:00', endTime: '12:00' }
            ],
            dayOffRequests: []
        });
        barberId = barber._id;
    });

    after(async () => {
        await mongoose.disconnect();
        await mongoServer.stop();
    });

    it('returns empty slots when barber is not working', async () => {
        // Find a day they aren't working (e.g. current day + 2)
        const anotherDateObj = addDays(startOfDay(new Date()), 2);
        const anotherDate = format(anotherDateObj, 'yyyy-MM-dd');

        const result = await getAvailableSlots({
            shopId, barberId, serviceId, 
            targetDate: anotherDate, 
            timezone: 'UTC'
        });
        assert.deepEqual(result.available, []);
        assert.equal(result.reason, 'Barber does not work on this day');
    });

    it('generates correct number of slots with NO appointments', async () => {
        const result = await getAvailableSlots({
            shopId, barberId, serviceId, 
            targetDate: targetDate, 
            timezone: 'UTC'
        });
        
        // 09:00 to 12:00 is 180 minutes.
        // Duration + Buffer = 45 minutes
        // Expected slots: 09:00, 09:45, 10:30, 11:15 = 4 slots
        assert.equal(result.available.length, 4);
        assert.equal(new Date(result.available[0].startTime).getUTCHours(), 9);
        assert.equal(new Date(result.available[0].startTime).getUTCMinutes(), 0);
    });

    it('blocks slots around an existing appointment', async () => {
        // Rebuild Barber explicitly with the same schedule
        const newApptStartTime = new Date(`${targetDate}T10:00:00Z`);
        const newApptEndTime = new Date(`${targetDate}T10:30:00Z`);
        
        // Create an appointment right at 10:00
        await Appointment.create({
            shopId, 
            barberId, 
            clientId: new mongoose.Types.ObjectId(),
            serviceId,
            startTime: newApptStartTime,
            endTime: newApptEndTime,
            status: 'confirmed',
            pricePaid: 30,
            paymentStatus: 'paid'
        });

        const result = await getAvailableSlots({
            shopId, barberId, serviceId, 
            targetDate: targetDate, 
            timezone: 'UTC'
        });

        // 09:00 -> 09:45 (OK)
        // 09:45 -> 10:30 (Blocked, overlaps 10:00-10:30)
        // 10:30 -> 11:15 (OK)
        // 11:15 -> 12:00 (OK)
        assert.equal(result.available.length, 3);
        assert.equal(new Date(result.available[0].startTime).getUTCHours(), 9);
        assert.equal(new Date(result.available[0].startTime).getUTCMinutes(), 0);

        assert.equal(new Date(result.available[1].startTime).getUTCHours(), 10);
        assert.equal(new Date(result.available[1].startTime).getUTCMinutes(), 30);
    });
});
