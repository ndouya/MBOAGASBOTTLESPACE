const request = require('supertest');
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'testsecret';

const db = { users: [], suppliers: [], products: [], orderItems: [] };
let uidc = 1; const uid = () => `u_${uidc++}`;

jest.mock('@prisma/client', () => {
  class UserDelegate {
    async findUnique({ where, include }) {
      const user = db.users.find((u) => u.id === where.id || u.email === where.email);
      if (!user) return null;
      const enriched = { ...user };
      if (include?.supplier) enriched.supplier = db.suppliers.find((s) => s.userId === user.id) || null;
      return enriched;
    }
  }
  class SupplierDelegate {
    async findUnique({ where }) {
      return db.suppliers.find((s) => s.userId === where.userId) || null;
    }
    async create({ data }) {
      const s = { id: `sup_${db.suppliers.length + 1}`, ...data };
      db.suppliers.push(s); return s;
    }
  }
  class ProductDelegate {
    async findMany({ where, include, orderBy }) {
      return db.products.filter((p) => p.supplierId === where.supplierId).map((p) => ({ ...p, orderItems: [] }));
    }
    async create({ data }) { const p = { id: `prod_${db.products.length + 1}`, ...data, createdAt: new Date(), updatedAt: new Date() }; db.products.push(p); return p; }
    async findFirst({ where }) { return db.products.find((p) => p.id === where.id && p.supplierId === where.supplierId) || null; }
    async update({ where, data }) { const idx = db.products.findIndex((p) => p.id === where.id); db.products[idx] = { ...db.products[idx], ...data }; return db.products[idx]; }
    async delete({ where }) { const idx = db.products.findIndex((p) => p.id === where.id); db.products.splice(idx, 1); return { count: 1 }; }
  }
  class PrismaClient {
    constructor(){ this.user = new UserDelegate(); this.supplier = new SupplierDelegate(); this.product = new ProductDelegate(); }
    async $transaction(fn) { return fn(this); }
  }
  return { PrismaClient };
});

const { app, server } = require('../server');
const jwt = require('jsonwebtoken');

describe('Supplier product CRUD', () => {
  afterAll((done) => { try { server.close(() => done()); } catch { done(); } });

  test('Create -> list -> update -> delete', async () => {
    // seed supplier user + profile
    const user = { id: uid(), email: 'sup@test.com', password: 'hash', name: 'Sup', phoneNumber: '+237', userType: 'SUPPLIER' };
    db.users.push(user);
    db.suppliers.push({ id: 'sup_1', userId: user.id, companyName: 'Co' });
    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET);

    // create product
    const create = await request(app)
      .post('/api/supplier/products')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: '6kg Cylinder', price: 8500, description: 'desc', imageUrl: '' });
    expect(create.status).toBe(201);

    // list products
    const list = await request(app)
      .get('/api/supplier/products')
      .set('Authorization', `Bearer ${token}`);
    expect(list.status).toBe(200);
    expect(Array.isArray(list.body.data)).toBe(true);
    const productId = list.body.data[0].id;

    // update product
    const update = await request(app)
      .put(`/api/supplier/products/${productId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: '6kg Cylinder PRO', price: 9000, description: 'better', imageUrl: '' });
    expect(update.status).toBe(200);

    // delete product
    const del = await request(app)
      .delete(`/api/supplier/products/${productId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(del.status).toBe(200);
  });
});
