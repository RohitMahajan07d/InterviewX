import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import express from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import User from '../models/User.model.js';
import UserPreparationPlan from '../models/UserPreparationPlan.model.js';
import preparationPlanRoutes from './preparationPlan.routes.js';

const originalJwtSecret = process.env.JWT_SECRET;
process.env.JWT_SECRET = 'preparation-planner-route-test-secret';

after(() => {
  if (originalJwtSecret === undefined) {
    delete process.env.JWT_SECRET;
  } else {
    process.env.JWT_SECRET = originalJwtSecret;
  }
});

const startApi = async (t, user) => {
  t.mock.method(User, 'findById', () => ({
    select: async () => user,
  }));
  const app = express();
  app.use(express.json());
  app.use('/api', preparationPlanRoutes);
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const baseUrl = `http://127.0.0.1:${server.address().port}/api`;
  const token = jwt.sign(
    { id: String(user._id), email: user.email },
    process.env.JWT_SECRET
  );
  const request = (path, options = {}) =>
    fetch(`${baseUrl}${path}`, {
      ...options,
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(options.headers || {}),
        Authorization: `Bearer ${token}`,
      },
    });
  return { request, user, baseUrl };
};

test('planner endpoints require the existing authenticated user session', async (t) => {
  const user = {
    _id: new mongoose.Types.ObjectId(),
    email: 'planner-test@example.invalid',
  };
  const { baseUrl } = await startApi(t, user);
  const response = await fetch(`${baseUrl}/preparation-plans`);
  assert.equal(response.status, 401);
  assert.equal((await response.json()).success, false);
});

test('current-plan API distinguishes a first-time user from a missing saved plan', async (t) => {
  const user = {
    _id: new mongoose.Types.ObjectId(),
    email: 'new-planner@example.invalid',
  };
  const { request } = await startApi(t, user);
  t.mock.method(UserPreparationPlan, 'findOne', () => ({
    sort() { return this; },
    select() { return this; },
    lean: async () => null,
  }));

  const response = await request('/preparation-plans/current');
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { success: true, data: null });
});

test('current-plan API returns a user’s existing active plan', async (t) => {
  const user = {
    _id: new mongoose.Types.ObjectId(),
    email: 'returning-planner@example.invalid',
  };
  const { request } = await startApi(t, user);
  const planId = new mongoose.Types.ObjectId();
  const plan = {
    _id: planId,
    userId: user._id,
    title: 'Saved preparation plan',
    companyName: 'Google',
    jobRole: 'Software Developer',
    dailyTasks: [],
  };
  let findCount = 0;
  t.mock.method(UserPreparationPlan, 'findOne', () => {
    findCount += 1;
    if (findCount === 1) {
      return {
        sort() { return this; },
        select() { return this; },
        lean: async () => ({ _id: planId }),
      };
    }
    return {
      select() { return this; },
      populate() { return this; },
      lean: async () => plan,
    };
  });

  const response = await request('/preparation-plans/current');
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.equal(result.data._id, planId.toString());
  assert.equal(result.data.title, plan.title);
  assert.equal(findCount, 2);
});

test('plan detail validates IDs and scopes ownership to req.user', async (t) => {
  const user = {
    _id: new mongoose.Types.ObjectId(),
    email: 'planner-owner@example.invalid',
  };
  const { request } = await startApi(t, user);
  const invalid = await request('/preparation-plans/not-an-object-id');
  assert.equal(invalid.status, 400);

  let observedFilter;
  t.mock.method(UserPreparationPlan, 'findOne', (filter) => {
    observedFilter = filter;
    return {
      select() { return this; },
      populate() { return this; },
      lean: async () => null,
    };
  });
  const response = await request(`/preparation-plans/${new mongoose.Types.ObjectId()}`);
  assert.equal(response.status, 404);
  assert.equal(observedFilter.userId.toString(), user._id.toString());
  assert.equal((await response.json()).success, false);
});

test('practice-attempt routes validate malformed IDs before persistence', async (t) => {
  const user = {
    _id: new mongoose.Types.ObjectId(),
    email: 'planner-practice@example.invalid',
  };
  const { request } = await startApi(t, user);
  const response = await request('/questions/not-an-id/practice-attempts', {
    method: 'POST',
    body: JSON.stringify({
      attemptId: 'attempt-12345678',
      result: 'correct',
      durationSeconds: 30,
    }),
  });
  assert.equal(response.status, 400);
});
