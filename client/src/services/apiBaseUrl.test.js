import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeApiBaseURL } from './apiBaseUrl.js';

test('default API base includes the backend mount prefix', () => {
  assert.equal(
    normalizeApiBaseURL(undefined),
    'http://localhost:5000/api'
  );
});

test('production builds use a same-origin API path unless explicitly configured', () => {
  assert.equal(normalizeApiBaseURL(undefined, true), '/api');
  assert.equal(
    normalizeApiBaseURL('https://api.interviewx.example', true),
    'https://api.interviewx.example/api'
  );
});

test('origin-only VITE_API_URL values are normalized to the backend API prefix', () => {
  assert.equal(
    normalizeApiBaseURL('http://localhost:5000'),
    'http://localhost:5000/api'
  );
  assert.equal(
    normalizeApiBaseURL('https://api.interviewx.example/'),
    'https://api.interviewx.example/api'
  );
});

test('existing or duplicated API suffixes are normalized without a duplicate prefix', () => {
  assert.equal(
    normalizeApiBaseURL('http://localhost:5000/api/'),
    'http://localhost:5000/api'
  );
  assert.equal(
    normalizeApiBaseURL('http://localhost:5000/api/api'),
    'http://localhost:5000/api'
  );
  assert.equal(normalizeApiBaseURL('/api/'), '/api');
});
