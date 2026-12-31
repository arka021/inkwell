// These tests cover everything that is decided before a database is needed.
process.env.JWT_SECRET = 'test-secret';
process.env.CLIENT_URL = 'http://localhost:5173';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const createApp = require('../app');
const { registrationError, cleanTags, escapeRegex } = require('../utils/validate');

let server;
let base;
const token = jwt.sign({ id: 1, username: 'tester' }, process.env.JWT_SECRET);
const call = (path, { method = 'GET', body, auth } = {}) =>
  fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(auth && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });

before(async () => {
  server = createApp().listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

test('health check responds', async () => {
  const res = await call('/api/health');
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { status: 'ok' });
});

test('unknown routes return a JSON 404', async () => {
  const res = await call('/api/nope');
  assert.equal(res.status, 404);
  assert.equal((await res.json()).message, 'Route not found');
});

test('protected routes need a valid token', async () => {
  assert.equal((await call('/api/messages/conversations')).status, 401);
  assert.equal((await call('/api/posts', { method: 'POST', body: {} })).status, 401);
});

test('malformed ids are a 404, not a server error', async () => {
  assert.equal((await call('/api/posts/bad-id')).status, 404);
  assert.equal((await call('/api/messages/conversations/abc/messages', { auth: true })).status, 404);
});

test('incomplete login and empty body are a 400', async () => {
  assert.equal((await call('/api/auth/login', { method: 'POST', body: { email: 'a@b.co' } })).status, 400);
  assert.equal((await call('/api/auth/register', { method: 'POST' })).status, 400);
});

test('posts without a title are rejected', async () => {
  const res = await call('/api/posts', { method: 'POST', auth: true, body: { content: 'x' } });
  assert.equal(res.status, 400);
});

test('registration rules', () => {
  const ok = { username: 'arif', email: 'arif@example.com', password: 'secret1' };
  assert.equal(registrationError(ok), null);
  assert.match(registrationError({ ...ok, username: 'ab' }), /3 to 50/);
  assert.match(registrationError({ ...ok, email: 'nope' }), /valid email/);
  assert.match(registrationError({ ...ok, password: '123' }), /at least 6/);
  assert.match(registrationError({ ...ok, password: { length: 9 } }), /required/);
});

test('tags are trimmed and deduplicated; search text is escaped', () => {
  assert.deepEqual(cleanTags([' node ', 'node', '', 5]), ['node']);
  assert.deepEqual(cleanTags('node'), []);
  assert.ok(new RegExp(escapeRegex('c++ (x)')).test('c++ (x)'));
});
