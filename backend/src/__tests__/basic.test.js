const request = require('supertest');

// Ensure we don't start the HTTP listener while testing
process.env.NODE_ENV = 'test';

const { app, server } = require('../server');

describe('API basic endpoints', () => {
  afterAll((done) => {
    try {
      server.close(() => done());
    } catch (_e) {
      done();
    }
  });

  test('GET /health should return 200 OK with status OK', async () => {
    const res = await request(app).get('/health');
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('status', 'OK');
  });

  test('POST /api/auth/register should validate body and fail with 400 on missing fields', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'user@example.com' }); // intentionally incomplete
    expect(res.statusCode).toBe(400);
    expect(res.body).toHaveProperty('success', false);
    expect(res.body).toHaveProperty('message');
  });

  test('POST /api/auth/login should validate body and fail with 400 on missing fields', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'user@example.com' }); // missing password
    expect(res.statusCode).toBe(400);
    expect(res.body).toHaveProperty('success', false);
    expect(res.body).toHaveProperty('message');
  });

  test('GET /api/customer/profile should require auth and fail with 401 without token', async () => {
    const res = await request(app).get('/api/customer/profile');
    expect(res.statusCode).toBe(401);
    expect(res.body).toHaveProperty('success', false);
  });

  test('GET unknown route should return 404 JSON', async () => {
    const res = await request(app).get('/api/this-route-does-not-exist');
    expect(res.statusCode).toBe(404);
    expect(res.body).toHaveProperty('success', false);
  });
});
