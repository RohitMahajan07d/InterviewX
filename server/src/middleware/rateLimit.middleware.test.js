import assert from 'node:assert/strict';
import test from 'node:test';
import { createUserRateLimiter } from './rateLimit.middleware.js';

const request = (id) => ({
  user: { _id: id },
  ip: '127.0.0.1',
  socket: { remoteAddress: '127.0.0.1' },
});

const response = () => ({
  headers: {},
  statusCode: 200,
  body: null,
  set(name, value) {
    this.headers[name] = value;
    return this;
  },
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

test('authenticated AI rate limits are isolated per user and return retry guidance', () => {
  const limiter = createUserRateLimiter({ windowMs: 60000, maxRequests: 1 });
  let nextCalls = 0;
  const next = () => { nextCalls += 1; };
  const firstUserResponse = response();
  const secondUserResponse = response();
  const limitedResponse = response();

  limiter(request('user-one'), firstUserResponse, next);
  limiter(request('user-two'), secondUserResponse, next);
  limiter(request('user-one'), limitedResponse, next);

  assert.equal(nextCalls, 2);
  assert.equal(limitedResponse.statusCode, 429);
  assert.equal(Number(limitedResponse.headers['Retry-After']) > 0, true);
  assert.equal(limitedResponse.body.success, false);
});
