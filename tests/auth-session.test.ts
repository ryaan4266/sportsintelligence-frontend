import assert from 'node:assert/strict';
import { after, before, test, type TestContext } from 'node:test';
import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';
import { createServer, type ViteDevServer } from 'vite';

let server: ViteDevServer;
let modules: Record<string, any>;
let tokens: typeof import('../src/utils/authToken');

before(async () => {
  server = await createServer({
    appType: 'custom',
    logLevel: 'silent',
    server: { hmr: false, middlewareMode: true },
  });
  const [client, auth, tokenModule] = await Promise.all([
    server.ssrLoadModule('/src/api/client.ts'),
    server.ssrLoadModule('/src/contexts/AuthContext.tsx'),
    server.ssrLoadModule('/src/utils/authToken.ts'),
  ]);
  modules = { ...client, ...auth };
  tokens = tokenModule as typeof tokens;
});

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}

test('stale login completion cannot restore an old user over a newer session', async () => {
  const pendingUser = deferred<Record<string, unknown>>();
  let currentRequest = 1;
  let token: string | null = null;
  let user: Record<string, unknown> | null = null;
  let clears = 0;

  const oldLogin = modules.completeLoginSession(
    { email: 'old@example.com', password: 'password' },
    {
      requestToken: async () => ({ access_token: 'old-token', token_type: 'bearer' }),
      requestUser: () => pendingUser.promise,
      isCurrent: () => currentRequest === 1,
      storeToken(value: string) {
        token = value;
      },
      clearToken() {
        clears += 1;
        token = null;
      },
      commitUser(value: Record<string, unknown> | null) {
        user = value;
      },
      clearSessionError() {},
    },
  );
  await Promise.resolve();
  assert.equal(token, 'old-token');

  currentRequest = 2;
  token = 'new-token';
  user = { id: 2, email: 'new@example.com' };
  pendingUser.resolve({ id: 1, email: 'old@example.com' });

  assert.equal(await oldLogin, false);
  assert.equal(token, 'new-token');
  assert.deepEqual(user, { id: 2, email: 'new@example.com' });
  assert.equal(clears, 0);
});

test('stale login failure cannot clear a newer token or user', async () => {
  const pendingUser = deferred<Record<string, unknown>>();
  let currentRequest = 1;
  let token: string | null = null;
  let user: Record<string, unknown> | null = null;
  let clears = 0;

  const oldLogin = modules.completeLoginSession(
    { email: 'old@example.com', password: 'password' },
    {
      requestToken: async () => ({ access_token: 'old-token', token_type: 'bearer' }),
      requestUser: () => pendingUser.promise,
      isCurrent: () => currentRequest === 1,
      storeToken(value: string) {
        token = value;
      },
      clearToken() {
        clears += 1;
        token = null;
      },
      commitUser(value: Record<string, unknown> | null) {
        user = value;
      },
      clearSessionError() {},
    },
  );
  await Promise.resolve();

  currentRequest = 2;
  token = 'new-token';
  user = { id: 2, email: 'new@example.com' };
  pendingUser.reject(new Error('old request failed'));

  assert.equal(await oldLogin, false);
  assert.equal(token, 'new-token');
  assert.deepEqual(user, { id: 2, email: 'new@example.com' });
  assert.equal(clears, 0);
});

after(async () => {
  await server.close();
});

function setUpTokenStorage(t: TestContext, initialToken: string) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
  const entries = new Map<string, string>();
  Object.defineProperty(globalThis, 'sessionStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => entries.get(key) ?? null,
      setItem: (key: string, value: string) => entries.set(key, value),
      removeItem: (key: string) => entries.delete(key),
    },
  });
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'sessionStorage', previous);
    else Reflect.deleteProperty(globalThis, 'sessionStorage');
  });
  tokens.setAccessToken(initialToken);
}

function unauthorized(config: InternalAxiosRequestConfig) {
  return new AxiosError('unauthorized', AxiosError.ERR_BAD_REQUEST, config, undefined, {
    config,
    data: { detail: 'unauthorized' },
    headers: {},
    status: 401,
    statusText: 'Unauthorized',
  });
}

test('a delayed 401 from a previous token cannot clear a newer session', async (t) => {
  setUpTokenStorage(t, 'old-token');
  t.after(modules.subscribeToAuthenticatedUnauthorized(tokens.clearAccessToken));
  const sent = deferred<InternalAxiosRequestConfig>();
  const response = deferred<AxiosResponse>();
  const rejected = assert.rejects(
    modules.apiClient.put('/ncaa/watchlist/123', undefined, {
      adapter(config: InternalAxiosRequestConfig) {
        sent.resolve(config);
        return response.promise;
      },
    }),
    { status: 401 },
  );

  const config = await sent.promise;
  tokens.setAccessToken('new-token');
  response.reject(unauthorized(config));
  await rejected;

  assert.equal(config.headers.get('Authorization'), 'Bearer old-token');
  assert.equal(tokens.getAccessToken(), 'new-token');
});

test('a current-token 401 clears the session while auth form errors remain local', async (t) => {
  setUpTokenStorage(t, 'current-token');
  let notifications = 0;
  t.after(modules.subscribeToAuthenticatedUnauthorized(() => {
    notifications += 1;
    tokens.clearAccessToken();
  }));
  const adapter = async (config: InternalAxiosRequestConfig) => {
    assert.equal(config.headers.get('Authorization'), 'Bearer current-token');
    throw unauthorized(config);
  };

  for (const path of ['/auth/login', '/auth/register']) {
    await assert.rejects(modules.apiClient.post(path, {}, { adapter }), { status: 401 });
  }
  assert.equal(notifications, 0);
  assert.equal(tokens.getAccessToken(), 'current-token');
  await assert.rejects(
    modules.apiClient.get('/ncaa/watchlist', { adapter }),
    { status: 401 },
  );
  assert.equal(notifications, 1);
  assert.equal(tokens.getAccessToken(), null);
});

test('an HTML wake-up response becomes a retryable error and a later request recovers', async () => {
  const wakeUpAdapter = async (config: InternalAxiosRequestConfig) => ({
    config, data: '<html><body>Starting service</body></html>',
    headers: { 'content-type': 'text/html; charset=utf-8' },
    status: 200, statusText: 'OK',
  });
  await assert.rejects(
    modules.apiClient.get('/ncaa/breakouts', { adapter: wakeUpAdapter }),
    (error) => {
      assert.match(modules.getTemporaryApiErrorMessage(error), /may still be starting.*try again/);
      return true;
    },
  );
  assert.match(
    modules.getTemporaryApiErrorMessage(new AxiosError('timeout', AxiosError.ECONNABORTED)),
    /may still be starting.*try again/,
  );

  const json = { items: [] };
  const recovered = await modules.apiClient.get('/ncaa/breakouts', {
    adapter: async (config: InternalAxiosRequestConfig) => ({
      ...await wakeUpAdapter(config), data: json,
      headers: { 'content-type': 'application/json' },
    }),
  });
  assert.deepEqual(recovered.data, json);
});
