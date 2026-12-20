import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import test from 'node:test';

test('static assets leave SPA routing to the Cloudflare Pages fallback', async () => {
  await access(new URL('../index.html', import.meta.url));
  await assert.rejects(access(new URL('../public/_redirects', import.meta.url)), { code: 'ENOENT' });
  await assert.rejects(access(new URL('../public/404.html', import.meta.url)), { code: 'ENOENT' });
});

test('static hosting assets include baseline security headers', async () => {
  const headers = await readFile(new URL('../public/_headers', import.meta.url), 'utf8');
  assert.match(headers, /X-Content-Type-Options: nosniff/);
  assert.match(headers, /Referrer-Policy: strict-origin-when-cross-origin/);
  assert.match(headers, /X-Frame-Options: DENY/);
  assert.match(headers, /Permissions-Policy:/);
});
