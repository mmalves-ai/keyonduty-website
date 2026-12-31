import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import { FIXED_NOW, freshIp, resetDb, setup, validContact } from './helpers.js';

describe('POST /api/contact', () => {
  let ctx;
  before(async () => {
    ctx = await setup();
  });
  after(async () => ctx.close());
  beforeEach(async () => {
    await resetDb(ctx.db);
    ctx.email.clear();
  });

  const post = (payload, ip = freshIp(), headers = {}) =>
    ctx.app.inject({
      method: 'POST',
      url: '/api/contact',
      headers: { 'x-forwarded-for': ip, 'user-agent': 'node-test', ...headers },
      payload,
    });

  test('valid message: 201, stored, notification + acknowledgement sent', async () => {
    const ip = freshIp();
    const res = await post(validContact({ pageUrl: 'https://site.test/contact' }), ip);
    assert.equal(res.statusCode, 201);
    assert.deepEqual(Object.keys(res.json()), ['ok', 'eventId']);
    assert.equal(res.json().ok, true);
    assert.match(res.json().eventId, /^lead_[0-9a-f]{8}-[0-9a-f-]{27}$/);
    assert.equal(res.headers['cache-control'], 'no-store');

    const rows = await ctx.db('contact_messages');
    assert.equal(rows.length, 1);
    const row = rows[0];
    assert.equal(row.name, 'Maria Silva');
    assert.equal(row.email, 'maria@example.com');
    assert.equal(row.company, 'Silva Rentals');
    assert.equal(row.phone, '+14155550123');
    assert.equal(row.topic, 'sales');
    assert.equal(row.locale, 'en');
    assert.equal(row.page_url, 'https://site.test/contact');
    assert.equal(row.user_agent, 'node-test');
    assert.equal(row.status, 'new');
    assert.match(row.ip_hash, /^[0-9a-f]{64}$/);
    assert.ok(!row.ip_hash.includes(ip));
    assert.equal(row.created_at.toISOString(), FIXED_NOW.toISOString());

    assert.equal(ctx.email.messages.length, 2);
    const [notification, ack] = ctx.email.messages;
    assert.equal(notification.to, 'support@site.test');
    assert.equal(notification.replyTo, 'maria@example.com');
    assert.equal(notification.from, 'KeyOnDuty <no-reply@site.test>');
    assert.equal(notification.subject, '[KeyOnDuty contact] Pricing: Maria Silva');
    assert.match(notification.text, /how the plan works/);
    assert.match(notification.text, /Phone: \+14155550123/);
    assert.match(notification.html, /^<!DOCTYPE html>/);

    assert.equal(ack.to, 'maria@example.com');
    assert.equal(ack.replyTo, 'support@site.test');
    assert.equal(ack.subject, 'We received your message');
    assert.match(ack.text, /^Hello,\n\nThanks for contacting KeyOnDuty\./);
    assert.ok(!ack.text.includes('Maria') && !ack.html.includes('Maria'), 'no visitor text in the ack');
    assert.match(ack.text, /"Pricing and plans"/);
    assert.match(ack.text, /KeyOnDuty, a Vinci Intelligence product/);
    assert.match(ack.text, /Vinci Intelligence LLC · 8 The Green, Suite A, Dover, DE 19901, United States/);
    assert.ok(ack.html.includes('<p>Hello,</p>'));
    assert.ok(ack.html.includes('lang="en"'));
    assert.ok(ack.html.includes('Vinci Intelligence LLC'));
  });

  test('Spanish acknowledgement for locale es', async () => {
    const res = await post(validContact({ locale: 'es', topic: 'support' }));
    assert.equal(res.statusCode, 201);
    const ack = ctx.email.messages[1];
    assert.equal(ack.subject, 'Recibimos su mensaje');
    assert.match(ack.text, /^Hola:\n\nGracias por comunicarse con KeyOnDuty\./);
    assert.match(ack.text, /le responderemos/);
    assert.match(ack.text, /Si usted no envió este mensaje, puede ignorar este correo\./);
    assert.ok(!/\b(tu|te|enviaste|puedes|comunicarte)\b/.test(ack.text), 'formal register only');
    assert.match(ack.text, /"Preguntas sobre el producto"/);
    assert.match(ack.text, /KeyOnDuty, un producto de Vinci Intelligence/);
    assert.ok(ack.html.includes('lang="es"'));
    const [row] = await ctx.db('contact_messages');
    assert.equal(row.locale, 'es');
  });

  test('Portuguese acknowledgement for locale pt (pt-BR)', async () => {
    const res = await post(validContact({ locale: 'pt-BR', topic: 'support' }));
    assert.equal(res.statusCode, 201);
    const ack = ctx.email.messages[1];
    assert.equal(ack.subject, 'Recebemos a sua mensagem');
    assert.match(ack.text, /^Olá,\n\nObrigado por entrar em contato com o KeyOnDuty\./);
    assert.match(ack.text, /Se você não enviou esta mensagem, pode ignorar este e-mail\./);
    assert.match(ack.text, /"Dúvidas sobre o produto"/);
    assert.match(ack.text, /KeyOnDuty, um produto Vinci Intelligence/);
    assert.ok(ack.html.includes('lang="pt"'));
    const [row] = await ctx.db('contact_messages');
    assert.equal(row.locale, 'pt');
  });

  test('privacy topic goes to PRIVACY_INBOX', async () => {
    const res = await post(validContact({ topic: 'privacy' }));
    assert.equal(res.statusCode, 201);
    assert.equal(ctx.email.messages[0].to, 'privacy@site.test');
    assert.equal(ctx.email.messages[0].subject, '[KeyOnDuty contact] Privacy: Maria Silva');
  });

  test('optional fields may be absent; HTML in the message is escaped', async () => {
    const res = await post({
      name: 'Joe',
      email: 'joe@example.com',
      topic: 'other',
      message: '<script>alert(1)</script> hello there',
      locale: 'en',
    });
    assert.equal(res.statusCode, 201);
    const [row] = await ctx.db('contact_messages');
    assert.equal(row.company, null);
    assert.equal(row.phone, null);
    const html = ctx.email.messages[0].html;
    assert.ok(!html.includes('<script>'));
    assert.ok(html.includes('&lt;script&gt;'));
  });

  test('invalid input: 400 validation_error with per-field messages, nothing stored or sent', async () => {
    const res = await post(
      validContact({ name: 'M', email: 'not-an-email', topic: 'press', message: 'short', phone: '12345' }),
    );
    assert.equal(res.statusCode, 400);
    const body = res.json();
    assert.equal(body.error.code, 'validation_error');
    assert.equal(typeof body.error.message, 'string');
    assert.equal(body.error.fields.name, 'Please enter your name.');
    assert.equal(body.error.fields.email, 'Please enter a valid email address.');
    assert.equal(body.error.fields.topic, 'Please choose a topic.');
    assert.equal(body.error.fields.message, 'Please tell us a little more (at least 10 characters).');
    assert.equal(body.error.fields.phone, 'Please enter a valid U.S. phone number.');
    assert.equal((await ctx.db('contact_messages')).length, 0);
    assert.equal(ctx.email.messages.length, 0);
  });

  test('invalid JSON returns the error shape', async () => {
    const res = await ctx.app.inject({
      method: 'POST',
      url: '/api/contact',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': freshIp() },
      payload: '{bad json',
    });
    assert.equal(res.statusCode, 400);
    assert.equal(res.json().error.code, 'bad_request');
  });

  test('the event id is unique, and absent for product questions and privacy requests', async () => {
    const answer = async (topic) => (await post(validContact({ topic }))).json();
    const ids = [(await answer('sales')).eventId, (await answer('other')).eventId];
    assert.notEqual(ids[0], ids[1]);
    assert.match((await answer('partnership')).eventId, /^lead_/);
    assert.deepEqual(await answer('support'), { ok: true });
    assert.deepEqual(await answer('privacy'), { ok: true });
    const refused = await post(validContact({ email: 'nope' }));
    assert.equal(refused.json().eventId, undefined);
  });

  test('honeypot filled: 201, nothing stored or sent', async () => {
    const res = await post(validContact({ website: 'http://spam.example' }));
    assert.equal(res.statusCode, 201);
    assert.deepEqual(res.json(), { ok: true });
    assert.equal((await ctx.db('contact_messages')).length, 0);
    assert.equal(ctx.email.messages.length, 0);
  });

  test('form-encoded posts are refused with 415 (JSON only)', async () => {
    const form = new URLSearchParams(validContact()).toString();
    const res = await post(form, freshIp(), { 'content-type': 'application/x-www-form-urlencoded' });
    assert.equal(res.statusCode, 415);
    assert.equal(res.json().error.code, 'unsupported_media_type');
    assert.equal((await ctx.db('contact_messages')).length, 0);
    assert.equal(ctx.email.messages.length, 0);
  });

  test('cross-site requests are refused with 403 forbidden_origin', async () => {
    const res = await post(validContact(), freshIp(), { origin: 'https://evil.example' });
    assert.equal(res.statusCode, 403);
    assert.equal(res.json().error.code, 'forbidden_origin');
    const fetchSite = await post(validContact(), freshIp(), { 'sec-fetch-site': 'cross-site' });
    assert.equal(fetchSite.statusCode, 403);
    assert.equal((await ctx.db('contact_messages')).length, 0);
    assert.equal(ctx.email.messages.length, 0);
  });

  test('control characters: refused in name and company, removed from the message', async () => {
    for (const fields of [
      { name: 'Maria\r\nBcc: x@evil.example' },
      { name: 'Ma\u0000ria' },
      { company: 'Acme\nInc' },
    ]) {
      const res = await post(validContact(fields));
      assert.equal(res.statusCode, 400, JSON.stringify(fields));
      assert.ok(res.json().error.fields[Object.keys(fields)[0]]);
    }
    assert.equal((await ctx.db('contact_messages')).length, 0);

    const res = await post(validContact({ message: 'Line one\r\nLine two\tok\u0000\u0007 end of message' }));
    assert.equal(res.statusCode, 201);
    const [row] = await ctx.db('contact_messages');
    assert.equal(row.message, 'Line one\nLine two\tok end of message');
  });

  test('acknowledgements stop above the global daily cap; messages are still stored and notified', async () => {
    const capped = await setup({ CONTACT_ACK_DAILY_MAX: '2' });
    try {
      for (let i = 0; i < 3; i += 1) {
        const res = await capped.app.inject({
          method: 'POST',
          url: '/api/contact',
          headers: { 'x-forwarded-for': freshIp() },
          payload: validContact(),
        });
        assert.equal(res.statusCode, 201);
      }
      assert.equal((await capped.db('contact_messages')).length, 3);
      const sent = capped.email.messages;
      assert.equal(sent.filter((m) => m.to === 'support@site.test').length, 3);
      assert.equal(sent.filter((m) => m.to === 'maria@example.com').length, 2);
    } finally {
      await capped.close();
    }
  });

  test('rate limit: 5 per IP per hour, then 429 rate_limited', async () => {
    const ip = freshIp();
    for (let i = 0; i < 5; i += 1) {
      const res = await post(validContact(), ip);
      assert.equal(res.statusCode, 201, `request ${i + 1}`);
    }
    const res = await post(validContact(), ip);
    assert.equal(res.statusCode, 429);
    assert.equal(res.json().error.code, 'rate_limited');
    assert.match(res.json().error.message, /support@site\.test/);
    assert.ok(res.headers['retry-after']);
    // Another visitor is not affected.
    const other = await post(validContact(), freshIp());
    assert.equal(other.statusCode, 201);
    assert.equal((await ctx.db('contact_messages')).length, 6);
  });

  test('rate limit cannot be reset with forged left-most X-Forwarded-For entries', async () => {
    const real = freshIp();
    for (let i = 0; i < 5; i += 1) {
      const res = await post(validContact(), `198.51.100.${i + 1}, ${real}`);
      assert.equal(res.statusCode, 201, `request ${i + 1}`);
    }
    const res = await post(validContact(), `198.51.100.99, ${real}`);
    assert.equal(res.statusCode, 429);
  });

  test('an email failure is logged; the visitor still gets 201 and the message is stored', async () => {
    const failing = {
      name: 'failing',
      async send() {
        throw new Error('SES down for maria@example.com');
      },
    };
    const other = await setup({}, { emailProvider: failing });
    try {
      const res = await other.app.inject({
        method: 'POST',
        url: '/api/contact',
        headers: { 'x-forwarded-for': freshIp() },
        payload: validContact(),
      });
      assert.equal(res.statusCode, 201);
      assert.equal((await other.db('contact_messages')).length, 1);
    } finally {
      await other.close();
    }
  });
});
