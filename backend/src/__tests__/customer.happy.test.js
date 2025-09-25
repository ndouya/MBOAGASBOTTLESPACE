const request = require('supertest');
const jwt = require('jsonwebtoken');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'testsecret';

// In-memory mock database
const db = {
  users: [],
  customers: [],
};

// Simple ID generator
let idCounter = 1;
const genId = () => `user_${idCounter++}`;

// Mock PrismaClient used across routes and middleware
jest.mock('@prisma/client', () => {
  class UserDelegate {
    async findFirst({ where, include }) {
      let candidates = [...db.users];

      if (where) {
        // Handle AND array with possible userType and nested OR
        if (Array.isArray(where.AND)) {
          for (const cond of where.AND) {
            if (cond.userType) {
              candidates = candidates.filter((u) => u.userType === cond.userType);
            }
            if (Array.isArray(cond.OR)) {
              const orConds = cond.OR;
              candidates = candidates.filter((u) =>
                orConds.some((c) => (c.email && u.email === c.email) || (c.phoneNumber && u.phoneNumber === c.phoneNumber))
              );
            }
          }
        }

        // Handle top-level OR as fallback
        if (Array.isArray(where.OR)) {
          const orConds = where.OR;
          candidates = candidates.filter((u) =>
            orConds.some((c) => (c.email && u.email === c.email) || (c.phoneNumber && u.phoneNumber === c.phoneNumber))
          );
        }
      }

      const user = candidates[0] || null;
      if (!user) return null;
      if (include && include.customer) {
        const customer = db.customers.find((c) => c.userId === user.id) || null;
        return { ...user, customer };
      }
      return { ...user };
    }
    async findUnique({ where, include, select }) {
      let user = null;
      if (where.id) {
        user = db.users.find((u) => u.id === where.id) || null;
      } else if (where.email) {
        user = db.users.find((u) => u.email === where.email) || null;
      }
      if (!user) return null;
      if (include && include.customer) {
        const customer = db.customers.find((c) => c.userId === user.id) || null;
        return { ...user, customer };
      }
      if (select) {
        const selected = {};
        for (const k of Object.keys(select)) {
          if (select[k]) selected[k] = user[k];
        }
        return selected;
      }
      return { ...user };
    }
    async create({ data }) {
      const newUser = {
        id: genId(),
        email: data.email,
        password: data.password,
        name: data.name,
        phoneNumber: data.phoneNumber,
        address: data.address || null,
        userType: data.userType,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      db.users.push(newUser);
      return newUser;
    }
    async update({ where, data }) {
      const idx = db.users.findIndex((u) => u.id === where.id);
      if (idx === -1) throw new Error('User not found');
      db.users[idx] = { ...db.users[idx], ...data, updatedAt: new Date() };
      return db.users[idx];
    }
    async count() {
      return db.users.length;
    }
  }

  class CustomerDelegate {
    async create({ data }) {
      const rec = {
        id: `cust_${db.customers.length + 1}`,
        userId: data.userId,
        latitude: data.latitude ?? null,
        longitude: data.longitude ?? null,
      };
      db.customers.push(rec);
      return rec;
    }
    async findUnique({ where }) {
      if (where.userId) {
        return db.customers.find((c) => c.userId === where.userId) || null;
      }
      return null;
    }
  }

  class PrismaClient {
    constructor() {
      this.user = new UserDelegate();
      this.customer = new CustomerDelegate();
    }
    async $transaction(fn) {
      return fn(this);
    }
  }

  return { PrismaClient };
});

const { app, server } = require('../server');

describe('Customer happy path', () => {
  afterAll((done) => {
    try {
      server.close(() => done());
    } catch (_e) {
      done();
    }
  });

  test('Customer register -> login -> profile', async () => {
    // Register
    const regRes = await request(app)
      .post('/api/customer/register')
      .send({
        name: 'Alice Customer',
        phone_number: '+237670000100',
        email: 'alice@example.com',
        password: 'password123',
        address: 'Yaoundé, Cameroon',
        latitude: 3.848,
        longitude: 11.5021,
      });

    expect(regRes.status).toBe(201);
    expect(regRes.body).toHaveProperty('success', true);
    expect(regRes.body).toHaveProperty('token');
    const token = regRes.body.token;

    // Login
    const loginRes = await request(app)
      .post('/api/customer/login')
      .send({ email: 'alice@example.com', password: 'password123' });

    expect(loginRes.status).toBe(200);
    expect(loginRes.body).toHaveProperty('success', true);
    expect(loginRes.body).toHaveProperty('token');

    // Profile
    const profRes = await request(app)
      .get('/api/customer/profile')
      .set('Authorization', `Bearer ${token}`);

    expect(profRes.status).toBe(200);
    expect(profRes.body).toHaveProperty('success', true);
    expect(profRes.body.user).toMatchObject({
      email: 'alice@example.com',
      name: 'Alice Customer',
      phone: '+237670000100',
    });
  });
});
