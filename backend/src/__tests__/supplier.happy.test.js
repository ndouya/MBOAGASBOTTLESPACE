const request = require('supertest');
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'testsecret';

const db = { users: [], suppliers: [] };
let userCounter = 1;
const uid = () => `u_${userCounter++}`;

jest.mock('@prisma/client', () => {
  class UserDelegate {
    async findUnique({ where, include }) {
      const user = where.email
        ? db.users.find((u) => u.email === where.email)
        : db.users.find((u) => u.id === where.id);
      if (!user) return null;
      const enriched = { ...user };
      if (include?.supplier) {
        enriched.supplier = db.suppliers.find((s) => s.userId === user.id) || null;
      }
      if (include?.admin) enriched.admin = null;
      if (include?.customer) enriched.customer = null;
      if (include?.deliveryAgent) enriched.deliveryAgent = null;
      return enriched;
    }
    async create({ data }) {
      const u = {
        id: uid(),
        email: data.email,
        password: data.password,
        name: data.name,
        phoneNumber: data.phoneNumber,
        address: data.address || null,
        userType: data.userType,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      db.users.push(u);
      return u;
    }
  }

  class SupplierDelegate {
    async create({ data }) {
      const s = {
        id: `sup_${db.suppliers.length + 1}`,
        userId: data.userId,
        companyName: data.companyName,
        businessLicense: data.businessLicense || null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      db.suppliers.push(s);
      return s;
    }
    async findUnique({ where, include }) {
      const s = db.suppliers.find((ss) => ss.userId === where.userId);
      if (!s) return null;
      if (include?.user) {
        return { ...s, user: db.users.find((u) => u.id === s.userId) };
      }
      return s;
    }
  }

  class PrismaClient {
    constructor() {
      this.user = new UserDelegate();
      this.supplier = new SupplierDelegate();
    }
    async $transaction(fn) { return fn(this); }
  }
  return { PrismaClient };
});

const { app, server } = require('../server');

describe('Supplier happy path', () => {
  afterAll((done) => { try { server.close(() => done()); } catch { done(); } });

  test('Register supplier -> login -> supplier profile', async () => {
    const reg = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'sup@example.com',
        password: 'password123',
        name: 'Supplier Zed',
        phoneNumber: '+237670000200',
        userType: 'SUPPLIER',
        companyName: 'Zed Gas',
        businessLicense: 'BL-0001'
      });
    expect(reg.status).toBe(201);
    const token = reg.body.data.token;

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'sup@example.com', password: 'password123' });
    expect(login.status).toBe(200);

    const prof = await request(app)
      .get('/api/supplier/profile')
      .set('Authorization', `Bearer ${token}`);
    expect(prof.status).toBe(200);
    expect(prof.body.data).toMatchObject({
      name: 'Supplier Zed',
      companyName: 'Zed Gas',
      email: 'sup@example.com'
    });
  });
});
