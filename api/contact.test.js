'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const handler = require('./contact.js');

function fakeRes() {
  const res = { statusCode: 0, body: null, headers: {} };
  res.status = (c) => ((res.statusCode = c), res);
  res.json = (b) => ((res.body = b), res);
  res.setHeader = (k, v) => (res.headers[k] = v);
  return res;
}
const post = (body, ip = '1.1.1.1') => ({ method: 'POST', body, headers: { 'x-forwarded-for': ip } });

test.beforeEach(() => {
  process.env.CALLMEBOT_PHONE = '+919385375007';
  process.env.CALLMEBOT_APIKEY = 'KEY123';
  handler.hits.clear();
});

test('rejects anything but POST', async () => {
  const res = fakeRes();
  await handler({ method: 'GET', headers: {} }, res);
  assert.equal(res.statusCode, 405);
  assert.equal(res.headers.Allow, 'POST');
});

test('needs a name and a message', async () => {
  const res = fakeRes();
  await handler(post({ name: 'Priya', message: '   ' }), res);
  assert.equal(res.statusCode, 400);
});

test('answers 500 when the WhatsApp secrets are missing', async () => {
  delete process.env.CALLMEBOT_APIKEY;
  const res = fakeRes();
  await handler(post({ name: 'Priya', message: 'Hello' }), res);
  assert.equal(res.statusCode, 500);
  assert.equal(res.body.error, 'not-configured');
});

test('silently ignores bots that fill the honeypot', async () => {
  const original = global.fetch;
  let called = false;
  global.fetch = async () => ((called = true), { ok: true });
  const res = fakeRes();
  await handler(post({ name: 'Bot', message: 'Buy now', website: 'http://spam' }), res);
  global.fetch = original;
  assert.equal(res.statusCode, 200);
  assert.equal(called, false);
});

test('sends the message to CallMeBot with the right parameters', async () => {
  const original = global.fetch;
  let url = '';
  global.fetch = async (u) => ((url = u), { ok: true });
  const res = fakeRes();
  await handler(post({ name: 'Priya', email: 'priya@example.com', message: 'Need an Angular dev' }), res);
  global.fetch = original;
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, { ok: true });
  const parsed = new URL(url);
  assert.equal(parsed.origin + parsed.pathname, 'https://api.callmebot.com/whatsapp.php');
  assert.equal(parsed.searchParams.get('phone'), '+919385375007');
  assert.equal(parsed.searchParams.get('apikey'), 'KEY123');
  const text = parsed.searchParams.get('text');
  assert.match(text, /New message from your portfolio/);
  assert.match(text, /Name: Priya/);
  assert.match(text, /Email: priya@example.com/);
  assert.match(text, /Need an Angular dev/);
});

test('accepts a JSON string body and cuts overlong fields', async () => {
  const original = global.fetch;
  let url = '';
  global.fetch = async (u) => ((url = u), { ok: true });
  const res = fakeRes();
  await handler(post(JSON.stringify({ name: 'P', message: 'x'.repeat(5000) })), res);
  global.fetch = original;
  assert.equal(res.statusCode, 200);
  const text = new URL(url).searchParams.get('text');
  assert.ok(text.length < 1100);
});

test('reports a gateway failure as 502', async () => {
  const original = global.fetch;
  global.fetch = async () => ({ ok: false });
  const res = fakeRes();
  await handler(post({ name: 'Priya', message: 'Hello' }), res);
  global.fetch = original;
  assert.equal(res.statusCode, 502);
});

test('limits how often one visitor can send', async () => {
  const original = global.fetch;
  global.fetch = async () => ({ ok: true });
  let last = 0;
  for (let i = 0; i < 6; i++) {
    const res = fakeRes();
    await handler(post({ name: 'Priya', message: 'Hello ' + i }, '9.9.9.9'), res);
    last = res.statusCode;
  }
  global.fetch = original;
  assert.equal(last, 429);
});

test('clean() strips control characters', () => {
  assert.equal(handler.clean('  hi\u0000 there\u0007 ', 50), 'hi there');
});
