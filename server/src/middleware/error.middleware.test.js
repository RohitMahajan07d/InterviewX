import assert from 'node:assert/strict';
import test from 'node:test';
import { errorHandler, notFoundHandler } from './error.middleware.js';

const response = () => ({
  statusCode: 200,
  body: null,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

test('server errors return a generic response instead of internal details', (t) => {
  t.mock.method(console, 'error', () => {});
  const res = response();
  errorHandler(
    new Error('sensitive database URI and user prompt'),
    { method: 'POST', path: '/api/plans' },
    res,
    () => {}
  );
  assert.equal(res.statusCode, 500);
  assert.equal(res.body.message, 'Something went wrong on the server.');
  assert.doesNotMatch(JSON.stringify(res.body), /database URI|user prompt/);
});

test('route-not-found responses do not echo query strings', () => {
  const res = response();
  notFoundHandler(
    { method: 'GET', originalUrl: '/missing?token=private' },
    res,
    () => {}
  );
  assert.equal(res.statusCode, 404);
  assert.equal(res.body.message, 'The requested route was not found.');
  assert.doesNotMatch(JSON.stringify(res.body), /private/);
});
