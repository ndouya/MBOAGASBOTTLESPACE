const request = require('supertest');
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'testsecret';

const db = { users: [], agents: [], customers: [], orders: [], orderItems: [], products: [] };
let idc = 1; const uid = () => `u_${idc++}`;

jest.mock('@prisma/client', () => {
  class UserDelegate {
    async findUnique({ where, include }) {
      const u = db.users.find((x) => x.id === where.id || x.email === where.email);
      if (!u) return null;
      const enriched = { ...u };
      if (include?.deliveryAgent) enriched.deliveryAgent = db.agents.find((a) => a.userId === u.id) || null;
      if (include?.customer) enriched.customer = db.customers.find((c) => c.userId === u.id) || null;
      return enriched;
    }
  }
  class AgentDelegate {
    async findUnique({ where }) { return db.agents.find((a) => a.userId === where.userId || a.id === where.id) || null; }
    async update({ where, data }) { const idx = db.agents.findIndex((a) => a.userId === where.userId || a.id === where.id); db.agents[idx] = { ...db.agents[idx], ...data }; return db.agents[idx]; }
  }
  class OrderDelegate {
    async findUnique({ where, include }) {
      const ord = db.orders.find((o) => o.id === where.id) || null;
      if (!ord) return null;
      const enriched = { ...ord };
      if (include?.customer) {
        const cust = db.customers.find((c) => c.id === ord.customerId) || null;
        const user = cust ? db.users.find((u) => u.id === cust.userId) || null : null;
        enriched.customer = cust ? { ...cust, user } : null;
      }
      if (include?.orderItems) {
        const items = db.orderItems.filter((oi) => oi.orderId === ord.id).map((oi) => ({
          ...oi,
          product: db.products.find((p) => p.id === oi.productId) || null,
        }));
        enriched.orderItems = items;
      }
      return enriched;
    }
    async findFirst({ where }) { return db.orders.find((o) => o.id === where.id && o.deliveryAgentId === where.deliveryAgentId) || null; }
    async update({ where, data, include }) {
      const idx = db.orders.findIndex((o) => o.id === where.id);
      db.orders[idx] = { ...db.orders[idx], ...data };
      // return with includes similar to findUnique
      return this.findUnique({ where, include: include || {} });
    }
  }
  class PrismaClient { constructor(){ this.user = new UserDelegate(); this.deliveryAgent = new AgentDelegate(); this.order = new OrderDelegate(); } }
  return { PrismaClient };
});

const { app, server } = require('../server');
const jwt = require('jsonwebtoken');

describe('Delivery agent order assignment and status updates', () => {
  afterAll((done) => { try { server.close(() => done()); } catch { done(); } });

  test('Agent accepts job then updates status', async () => {
    // Seed users
    const agentUser = { id: uid(), email: 'a@test.com', password: 'hash', name: 'Agent', userType: 'DELIVERY_AGENT' };
    const custUser = { id: uid(), email: 'c@test.com', password: 'hash', name: 'Cust', userType: 'CUSTOMER' };
    db.users.push(agentUser, custUser);
    db.agents.push({ id: 'ag1', userId: agentUser.id, isAvailable: true });
    db.customers.push({ id: 'cu1', userId: custUser.id });

    // Unassigned CONFIRMED order
    db.orders.push({ id: 'o1', customerId: 'cu1', deliveryAgentId: null, orderStatus: 'CONFIRMED', totalPrice: 10000, deliveryAddress: 'Addr' });

    const token = jwt.sign({ userId: agentUser.id }, process.env.JWT_SECRET);

    // Accept job
    const acc = await request(app)
      .post('/api/agent/jobs/o1/accept')
      .set('Authorization', `Bearer ${token}`);
    expect(acc.status).toBe(200);

    // Update status to PREPARING
    const up1 = await request(app)
      .put('/api/agent/orders/o1/status')
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'PREPARING' });
    expect(up1.status).toBe(200);

    // Update status to OUT_FOR_DELIVERY
    const up2 = await request(app)
      .put('/api/agent/orders/o1/status')
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'OUT_FOR_DELIVERY' });
    expect(up2.status).toBe(200);

    // Update status to DELIVERED
    const up3 = await request(app)
      .put('/api/agent/orders/o1/status')
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'DELIVERED' });
    expect(up3.status).toBe(200);
  });
});
