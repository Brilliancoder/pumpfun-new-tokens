import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { call, MemecoinApiError } from '../lib/client.js';

test('CLI --version and -v print package version without an API key', () => {
  const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  const cli = fileURLToPath(new URL('../cli.js', import.meta.url));
  const env = { ...process.env };
  delete env.MEMECOINAPI_KEY;
  for (const flag of ['--version', '-v']) {
    const r = spawnSync(process.execPath, [cli, flag], { encoding: 'utf8', env });
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout.trim(), version);
  }
});

test('client supports baseUrl override and opt-in GET retry on 503', async () => {
  const origFetch = globalThis.fetch;
  let attempts = 0;
  globalThis.fetch = async (url) => {
    attempts++;
    assert.ok(String(url).startsWith('https://proxy.example.test/v1/test'));
    if (attempts === 1) return new Response(JSON.stringify({ error: { message: 'busy' } }), { status: 503 });
    return new Response(JSON.stringify({ data: { ok: true } }), { status: 200 });
  };
  try {
    const data = await call('/v1/test', { key: 'test_key', baseUrl: 'https://proxy.example.test/', retry: 1, baseDelayMs: 1 });
    assert.deepEqual(data, { ok: true });
    assert.equal(attempts, 2);
  } finally {
    globalThis.fetch = origFetch;
  }
});

test('MemecoinApiError serializes cleanly with toJSON()', () => {
  const err = new MemecoinApiError('rate limited', 429, 'rate_limit', 5);
  assert.deepEqual(err.toJSON(), { name: 'MemecoinApiError', message: 'rate limited', status: 429, code: 'rate_limit', retryAfter: 5 });
});
