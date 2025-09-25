const request = require('supertest');
const jwt = require('jsonwebtoken');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'testsecret';

const db = { users: [] };

jest.mock('@prisma/client', () => {
  class UserDelegate {
    async findUnique({ where }) {
      return db.users.find((u) => u.id === where.id) || null;
    }
    async findMany({ where, select, orderBy, skip, take }) {
      let arr = [...db.users];
      if (where?.userType) arr = arr.filter((u) => u.userType === where.userType);
      if (where?.OR) {
        arr = arr.filter((u) =>
          where.OR.some((cond) =>
            (cond.name && u.name.includes(cond.name.contains)) ||
            (cond.email && u.email.includes(cond.email.contains)) ||
            (cond.phoneNumber && u.phoneNumber.includes(cond.phoneNumber.contains))
          )
        );
      }
      return arr.slice(skip || 0, (skip || 0) + (take || arr.length)).map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        phoneNumber: u.phoneNumber,
        address: u.address || null,
        userType: u.userType,
        isActive: true,
        createdAt: u.createdAt || new Date(),
        customer: null,
        supplier: null,
        deliveryAgent: null,
        admin: u.userType === 'ADMIN' ? { id: 'admin_prof' } : null,
      }));
    }
    async count({ where }) {
      if (!where) return db.users.length;
      return db.users.filter((u) => (where.userType ? u.userType === where.userType : true)).length;
    }
  }
  class PrismaClient { constructor(){ this.user = new UserDelegate(); } }
  return { PrismaClient };
});

const { app, server } = require('../server');

describe('Admin-only GET /api/users', () => {
  beforeAll(() => {
    db.users.push(
      { id: 'a1', email: 'admin@test.com', name: 'Admin', phoneNumber: '+237', userType: 'ADMIN' },
      { id: 'c1', email: 'cust@test.com', name: 'Cust', phoneNumber: '+2376', userType: 'CUSTOMER' }
    );
  });

  afterAll((done) => { try { server.close(() => done()); } catch { done(); } });

  test('401 when no token', async () => {
    const res = await request(app).get('/api/users');
    expect(res.status).toBe(401);
  });

  test('403 when non-admin token', async () => {
    const token = jwt.sign({ userId: 'c1' }, process.env.JWT_SECRET);
    const res = await request(app).get('/api/users').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(403);
  });

  test('200 and returns users when admin token', async () => {
    const token = jwt.sign({ userId: 'a1' }, process.env.JWT_SECRET);
    const res = await request(app).get('/api/users').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('users');
    expect(Array.isArray(res.body.data.users)).toBe(true);
  });
});
