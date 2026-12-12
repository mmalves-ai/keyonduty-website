import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { setup } from './helpers.js';

describe('GET /api/health', () => {
  let ctx;
  before(async () => {
    ctx = await setup();
  });
  after(async () => ctx.close());

  test('returns { status, db, email } with no-store', async () => {
    const res = await ctx.app.inject({ method: 'GET', url: '/api/health' });
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.json(), { status: 'ok', db: 'ok', email: 'log' });
    assert.equal(res.headers['cache-control'], 'no-store');
  });

  test('unknown routes use the error shape', async () => {
    const res = await ctx.app.inject({ method: 'GET', url: '/api/nope' });
    assert.equal(res.statusCode, 404);
    assert.deepEqual(res.json(), { error: { code: 'not_found', message: 'Not found.' } });
    assert.equal(res.headers['cache-control'], 'no-store');
  });
});

describe('GET /api/health with the database down', () => {
  test('503 with db: error', async () => {
    const brokenDb = {
      raw: async () => {
        throw new Error('connect ECONNREFUSED');
      },
    };
    const ctx = await setup({}, { db: brokenDb });
    try {
      const res = await ctx.app.inject({ method: 'GET', url: '/api/health' });
      assert.equal(res.statusCode, 503);
      assert.deepEqual(res.json(), { status: 'error', db: 'error', email: 'log' });
    } finally {
      await ctx.close();
    }
  });
});
