import assert from 'node:assert/strict';
import test from 'node:test';
import { generateAudio, streamAudio } from './murf.service.js';

const API_KEY = 'murf-test-api-key';
const USER_TEXT = 'private interview "response" with private@example.test';
const AUTHORIZATION_VALUE = 'Bearer private-auth-value';

const makeErrorResponse = () => ({
  ok: false,
  status: 403,
  text: async () => JSON.stringify({
    error: 'invalid_api_key',
    error_message: `The request was rejected: ${USER_TEXT}`,
    apiKey: API_KEY,
    authorization: AUTHORIZATION_VALUE,
    text: USER_TEXT,
  }),
});

const installMurfMocks = (t) => {
  const previousApiKey = process.env.MURF_API_KEY;
  process.env.MURF_API_KEY = API_KEY;
  t.after(() => {
    if (previousApiKey === undefined) {
      delete process.env.MURF_API_KEY;
    } else {
      process.env.MURF_API_KEY = previousApiKey;
    }
  });

  const logs = [];
  t.mock.method(console, 'error', (...args) => logs.push(args));
  t.mock.method(globalThis, 'fetch', async () => makeErrorResponse());
  return logs;
};

const assertSafeMurfErrorLog = (logs) => {
  const entry = logs.find(([message]) => message === 'Murf API request failed');
  assert.ok(entry);
  assert.equal(entry[1].httpStatus, 403);
  assert.match(entry[1].responseBody, /invalid_api_key/);

  const serializedLogs = JSON.stringify(logs);
  assert.equal(serializedLogs.includes(API_KEY), false);
  assert.equal(serializedLogs.includes(AUTHORIZATION_VALUE), false);
  assert.equal(serializedLogs.includes(USER_TEXT), false);
  assert.equal(serializedLogs.includes('private interview'), false);
  assert.equal(serializedLogs.includes('private@example.test'), false);
};

test('generateAudio logs a sanitized Murf error body and preserves its fallback', async (t) => {
  const logs = installMurfMocks(t);

  await assert.rejects(
    generateAudio(USER_TEXT),
    { message: 'Voice generation service is currently unavailable.' }
  );
  assertSafeMurfErrorLog(logs);
});

test('streamAudio logs a sanitized Murf error body and preserves its fallback', async (t) => {
  const logs = installMurfMocks(t);
  const response = {
    headersSent: false,
  };

  await assert.rejects(
    streamAudio(USER_TEXT, response),
    { message: 'Voice generation service is currently unavailable.' }
  );
  assertSafeMurfErrorLog(logs);
});
