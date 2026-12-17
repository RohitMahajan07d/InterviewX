import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import app from './app.js';

const server = app.listen(0, '127.0.0.1');
await new Promise((resolve) => server.once('listening', resolve));
after(() => new Promise((resolve) => server.close(resolve)));

const baseUrl = `http://127.0.0.1:${server.address().port}`;
const allowedOrigins = [
  'http://localhost:5173',
  'https://interview-x-six.vercel.app',
];

test('CORS allows local and deployed frontends and handles preflight requests', async () => {
  for (const origin of allowedOrigins) {
    const response = await fetch(`${baseUrl}/api/preparation-plans/current`, {
      method: 'OPTIONS',
      headers: {
        Origin: origin,
        'Access-Control-Request-Method': 'GET',
        'Access-Control-Request-Headers': 'authorization,content-type',
      },
    });

    assert.equal(response.status, 204);
    assert.equal(response.headers.get('access-control-allow-origin'), origin);
    assert.match(response.headers.get('access-control-allow-methods'), /GET/);
    assert.match(response.headers.get('access-control-allow-headers'), /authorization/i);
    assert.match(response.headers.get('access-control-allow-headers'), /content-type/i);
  }
});

test('CORS returns the requesting allowed origin and excludes unapproved origins', async () => {
  for (const origin of allowedOrigins) {
    const response = await fetch(`${baseUrl}/api/preparation-plans/current`, {
      headers: { Origin: origin },
    });
    assert.equal(response.status, 401);
    assert.equal(response.headers.get('access-control-allow-origin'), origin);
  }

  const unapproved = await fetch(`${baseUrl}/api/preparation-plans/current`, {
    headers: { Origin: 'https://unapproved.example' },
  });
  assert.equal(unapproved.status, 401);
  assert.equal(unapproved.headers.get('access-control-allow-origin'), null);
});
