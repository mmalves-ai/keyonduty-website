import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import { purgeContactMessages, purgeSmsConsents } from '../src/services/retention.js';
import { FIXED_NOW, resetDb, setup } from './helpers.js';

const consent = (fields) => ({
  phone_enc: 'v1:x:y:z',
  phone_hash: 'a'.repeat(64),
  consent_text: 'text',
  consent_text_version: 'sms-optin-v2',
  consented_at: new Date('2018-01-01T00:00:00Z'),
  ip: '10.0.0.1',
  ...fields,
});

describe('retention and DB error hygiene', () => {
  let ctx;
  before(async () => {
    ctx = await setup();
  });
  after(async () => ctx.close());
  beforeEach(async () => resetDb(ctx.db));

  test('SMS consents: deleted 5 years after revocation; active consents are kept', async () => {
    await ctx
      .db('sms_consents')
      .insert([
        consent({ email: 'active@example.com', revoked_at: null }),
        consent({ email: 'old@example.com', revoked_at: new Date('2021-12-01T00:00:00Z') }),
        consent({ email: 'recent@example.com', revoked_at: new Date('2022-01-01T00:00:00Z') }),
      ]);
    const removed = await purgeSmsConsents(ctx.db, { years: 5, now: FIXED_NOW });
    assert.equal(removed, 1);
    const left = (await ctx.db('sms_consents').orderBy('email')).map((r) => r.email);
    assert.deepEqual(left, ['active@example.com', 'recent@example.com']);
  });

  test('contact messages: deleted after the configured months', async () => {
    const row = (created_at) => ({
      name: 'A B',
      email: 'a@example.com',
      topic: 'other',
      message: 'hello there friend',
      ip_hash: 'b'.repeat(64),
      created_at,
    });
    await ctx
      .db('contact_messages')
      .insert([row(new Date('2024-12-01T00:00:00Z')), row(new Date('2025-01-01T00:00:00Z'))]);
    assert.equal(await purgeContactMessages(ctx.db, { months: 24, now: FIXED_NOW }), 1);
    assert.equal((await ctx.db('contact_messages')).length, 1);
  });

  test('a failed INSERT does not put bound values (PII) into the error message', async () => {
    const err = await ctx
      .db('contact_messages')
      .insert({
        name: null, // NOT NULL violation
        email: 'secret-person@example.com',
        topic: 'other',
        message: 'SECRET-MESSAGE-BODY',
        ip_hash: 'c'.repeat(64),
        user_agent: 'SECRET-UA',
      })
      .then(
        () => null,
        (e) => e,
      );
    assert.ok(err, 'insert should fail');
    for (const value of ['secret-person', 'SECRET-MESSAGE-BODY', 'SECRET-UA']) {
      assert.ok(!err.message.includes(value), `error message leaks "${value}": ${err.message}`);
    }
  });
});
