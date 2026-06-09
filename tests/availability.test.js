import { jest } from '@jest/globals';
import request from 'supertest';

// We must mock the module before importing app or pool
jest.unstable_mockModule('../src/config/db.js', () => ({
  default: {
    execute: jest.fn()
  }
}));

jest.unstable_mockModule('../src/middleware/auth.js', () => ({
  verifyToken: (req, res, next) => {
    req.userId = 'mock-user-id';
    req.userRole = 'CLIENT';
    next();
  },
  requireRole: () => (req, res, next) => next()
}));

// Now import the modules that use the mock
const { default: app } = await import('../src/app.js');
const { default: pool } = await import('../src/config/db.js');
const { ROLES } = await import('../src/config/constants.js');

describe('Availability Engine Integration Tests', () => {
  const shopId = '123';
  const serviceId = '456';
  const date = '2026-05-01';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return available slots when no appointments exist', async () => {
    // 1. Mock Operating Hours: Open 09:00 to 12:00
    pool.execute.mockResolvedValueOnce([[{ open_time: '09:00', close_time: '12:00', is_closed: 0 }]]);
    // 2. Mock Service Duration: 60 minutes
    pool.execute.mockResolvedValueOnce([[{ duration_minutes: 60 }]]);
    // 3. Mock Shop Chairs: 2 chairs
    pool.execute.mockResolvedValueOnce([[{ chairs: 2 }]]);
    // 4. Mock Existing Appointments: None
    pool.execute.mockResolvedValueOnce([[]]);

    const res = await request(app)
      .get(`/api/availability/${shopId}`)
      .query({ date, serviceId });

    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.slots).toEqual(['09:00', '10:00', '11:00']);
  });

  it('should filter out slots that exceed chair capacity', async () => {
    // 1. Mock Operating Hours: Open 09:00 to 11:00
    pool.execute.mockResolvedValueOnce([[{ open_time: '09:00', close_time: '11:00', is_closed: 0 }]]);
    // 2. Mock Service Duration: 60 minutes
    pool.execute.mockResolvedValueOnce([[{ duration_minutes: 60 }]]);
    // 3. Mock Shop Chairs: 1 chair
    pool.execute.mockResolvedValueOnce([[{ chairs: 1 }]]);
    // 4. Mock Existing Appointments: One at 09:00
    pool.execute.mockResolvedValueOnce([[
      { start_time: `${date}T09:00:00`, end_time: `${date}T10:00:00` }
    ]]);

    const res = await request(app)
      .get(`/api/availability/${shopId}`)
      .query({ date, serviceId });

    expect(res.statusCode).toEqual(200);
    expect(res.body.data.slots).toEqual(['10:00']);
  });
});
