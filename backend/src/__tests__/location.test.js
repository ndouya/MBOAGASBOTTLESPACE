const request = require('supertest');
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'testsecret';

// Mock axios to avoid real HTTP calls to Nominatim
jest.mock('axios', () => ({
  get: jest.fn(async (url, { params }) => {
    if (url.includes('/search')) {
      return { data: [{ lat: '3.8480', lon: '11.5021', display_name: 'Yaoundé, Cameroon', address: {}, boundingbox: [] }] };
    }
    if (url.includes('/reverse')) {
      return { data: { lat: '3.8480', lon: '11.5021', display_name: 'Yaoundé, Cameroon', address: {} } };
    }
    return { data: {} };
  })
}));

const jwt = require('jsonwebtoken');
const { app, server } = require('../server');

// Minimal mock prisma only for auth middleware user lookup
const db = { users: [{ id: 'u1', email: 'x@test.com', name: 'X', phoneNumber: '+2376', userType: 'CUSTOMER' }], customers: [{ id: 'c1', userId: 'u1' }] };
jest.mock('@prisma/client', () => {
  class UserDelegate { async findUnique({ where, include }) { const u = db.users.find((x) => x.id === where.id); return u ? { ...u, customer: db.customers.find((c) => c.userId === u.id) } : null; } }
  class PrismaClient { constructor(){ this.user = new UserDelegate(); } }
  return { PrismaClient };
});

describe('Location endpoints with OSM (mocked)', () => {
  afterAll((done) => { try { server.close(() => done()); } catch { done(); } });

  test('POST /api/location/geocode returns mocked coords', async () => {
    const token = jwt.sign({ userId: 'u1' }, process.env.JWT_SECRET);
    const res = await request(app)
      .post('/api/location/geocode')
      .set('Authorization', `Bearer ${token}`)
      .send({ address: 'Bastos, Yaoundé', countryCode: 'CM' });
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('latitude', 3.8480);
    expect(res.body.data).toHaveProperty('longitude', 11.5021);
  });

  test('POST /api/location/reverse-geocode returns mocked address', async () => {
    const token = jwt.sign({ userId: 'u1' }, process.env.JWT_SECRET);
    const res = await request(app)
      .post('/api/location/reverse-geocode')
      .set('Authorization', `Bearer ${token}`)
      .send({ latitude: 3.8480, longitude: 11.5021 });
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('latitude', 3.8480);
    expect(res.body.data).toHaveProperty('longitude', 11.5021);
  });
});
