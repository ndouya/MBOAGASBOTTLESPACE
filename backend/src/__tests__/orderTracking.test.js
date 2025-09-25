const request = require('supertest');
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'testsecret';

const db = { users: [], customers: [], agents: [], orders: [], orderItems: [], products: [] };
let idc = 1;
const uid = () => `u_${idc++}`;

jest.mock('@prisma/client', () => {
  class UserDelegate {
    async findUnique({ where, include }) {
      const u = db.users.find((x) => x.id === where.id || x.email === where.email);
      if (!u) return null;
      const enriched = { ...u };
      if (include?.customer) enriched.customer = db.customers.find((c) => c.userId === u.id) || null;
      if (include?.deliveryAgent) enriched.deliveryAgent = db.agents.find((a) => a.userId === u.id) || null;
      return enriched;
    }
  }
  class CustomerDelegate {
    async findUnique({ where }) {
      if (where.userId) return db.customers.find((c) => c.userId === where.userId) || null;
      if (where.id) return db.customers.find((c) => c.id === where.id) || null;
      return null;
    }
  }
  class AgentDelegate {
    async findUnique({ where, include }) {
      const a = db.agents.find((ag) => ag.id === where.id || ag.userId === where.userId) || null;
      if (!a) return null;
      if (include?.user) return { ...a, user: db.users.find((u) => u.id === a.userId) };
      return a;
    }
  }
  class OrderDelegate {
    async findFirst({ where, include }) {
      const ord = db.orders.find((o) => o.id === where.id && o.customerId === where.customerId);
      if (!ord) return null;
      const enriched = { ...ord };
      if (include?.orderItems) enriched.orderItems = db.orderItems.filter((oi) => oi.orderId === ord.id).map((oi) => ({ ...oi, product: db.products.find((p) => p.id === oi.productId) }));
      if (include?.deliveryAgent) enriched.deliveryAgent = ord.deliveryAgentId ? await new AgentDelegate().findUnique({ where: { id: ord.deliveryAgentId }, include: { user: true } }) : null;
      return enriched;
    }
  }
  class PrismaClient {
    constructor() {
      this.user = new UserDelegate();
      this.customer = new CustomerDelegate();
      this.deliveryAgent = new AgentDelegate();
      this.order = new OrderDelegate();
    }
  }
  return { PrismaClient };
});

const { app, server } = require('../server');
const jwt = require('jsonwebtoken');

describe('Order tracking endpoint', () => {
  afterAll((done) => { try { server.close(() => done()); } catch { done(); } });

  test('Returns normalized status and locations', async () => {
    // Seed minimal in-memory records
    const customerUser = { id: uid(), email: 'cust@test.com', password: 'hash', name: 'Cust', phoneNumber: '+2376', userType: 'CUSTOMER', address: 'Addr' };
    const agentUser = { id: uid(), email: 'agent@test.com', password: 'hash', name: 'Agent', phoneNumber: '+2377', userType: 'DELIVERY_AGENT' };
    db.users.push(customerUser, agentUser);

    const customer = { id: 'c1', userId: customerUser.id, latitude: 3.84, longitude: 11.50 };
    db.customers.push(customer);

    const agent = { id: 'a1', userId: agentUser.id, currentLatitude: 3.85, currentLongitude: 11.51 };
    db.agents.push(agent);

    const order = { id: 'o1', customerId: customer.id, deliveryAgentId: agent.id, orderStatus: 'OUT_FOR_DELIVERY', totalPrice: 10000, deliveryAddress: 'XYZ' };
    db.orders.push(order);

    const token = jwt.sign({ userId: customerUser.id }, process.env.JWT_SECRET);

    const res = await request(app)
      .get('/api/customer/orders/o1/track')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.order.status).toBe('IN_TRANSIT');
    expect(res.body.order.driverLocation).toMatchObject({ latitude: expect.any(Number), longitude: expect.any(Number) });
    expect(res.body.order.customerLocation).toMatchObject({ latitude: 3.84, longitude: 11.50 });
  });
});
