require('dotenv').config();
const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../app');
const Transaction = require('../models/Transaction');
const Budget = require('../models/Budget');

beforeAll(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
});

afterAll(async () => {
  await mongoose.connection.close();
});

beforeEach(async () => {
  await Transaction.deleteMany({});
  await Budget.deleteMany({});
});

describe('SpendWise API Integration Tests', () => {
  test('POST /api/transactions creates valid transaction (201) and rejects invalid input (400)', async () => {
    const validRes = await request(app)
      .post('/api/transactions')
      .send({ description: 'Lunch', amount: -250, category: 'food', date: '2026-12-16' });
    expect(validRes.statusCode).toBe(201);
    expect(validRes.body.data.description).toBe('Lunch');

    const invalidRes = await request(app)
      .post('/api/transactions')
      .send({ description: '', amount: 'invalid', category: 'unknown' });
    expect(invalidRes.statusCode).toBe(400);
  });

  test('GET, PUT, DELETE /api/transactions CRUD workflow', async () => {
    const created = await request(app)
      .post('/api/transactions')
      .send({ description: 'Salary', amount: 50000, category: 'other', date: '2026-12-01' });
    const id = created.body.data._id;

    const listRes = await request(app).get('/api/transactions');
    expect(listRes.statusCode).toBe(200);
    expect(listRes.body.data.length).toBe(1);

    const updateRes = await request(app)
      .put(`/api/transactions/${id}`)
      .send({ description: 'Monthly Salary', amount: 55000 });
    expect(updateRes.statusCode).toBe(200);
    expect(updateRes.body.data.amount).toBe(55000);

    const delRes = await request(app).delete(`/api/transactions/${id}`);
    expect(delRes.statusCode).toBe(200);
  });

  test('POST /api/budgets and GET /api/summary?month=2026-12', async () => {
    await request(app)
      .post('/api/budgets')
      .send({ category: 'food', amount: 5000, period: '2026-12' })
      .expect(201);

    await request(app)
      .post('/api/transactions')
      .send({ description: 'Groceries', amount: -3200, category: 'food', date: '2026-12-10' })
      .expect(201);

    const summaryRes = await request(app).get('/api/summary?month=2026-12');
    expect(summaryRes.statusCode).toBe(200);
    expect(summaryRes.body.data.transactionSummary.expenses).toBe(3200);
    expect(summaryRes.body.data.budgetSummary.totalBudgeted).toBe(5000);
  });
});