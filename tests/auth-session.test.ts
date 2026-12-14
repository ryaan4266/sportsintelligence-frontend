import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import axios, { AxiosError, AxiosHeaders } from 'axios';
import { createServer, type ViteDevServer } from 'vite';

let server: ViteDevServer;
let modules: Record<string, any>;

before(async () => {
  server = await createServer({
    appType: 'custom',
    logLevel: 'silent',
    server: { hmr: false, middlewareMode: true },
  });
  const [client, auth] = await Promise.all([
    server.ssrLoadModule('/src/api/client.ts'),
    server.ssrLoadModule('/src/contexts/AuthContext.tsx'),
  ]);
  modules = { ...client, ...auth };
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

test('authenticated 401 notifies session owner while login 401 remains local', async () => {
  let notifications = 0;
  const unsubscribe = modules.subscribeToAuthenticatedUnauthorized(() => {
    notifications += 1;
  });
  modules.apiClient.defaults.adapter = async (config: Record<string, any>) => {
    const response = {
      config,
      data: { detail: 'unauthorized' },
      headers: {},
      status: 401,
      statusText: 'Unauthorized',
    };
    throw new AxiosError(
      'unauthorized',
      AxiosError.ERR_BAD_REQUEST,
      config as any,
      undefined,
      response as any,
    );
  };

  await assert.rejects(
    modules.apiClient.get('/ncaa/watchlist', {
      headers: new AxiosHeaders({ Authorization: 'Bearer expired' }),
    }),
    (error: unknown) => axios.isAxiosError(error),
  );
  assert.equal(notifications, 1);

  await assert.rejects(
    modules.apiClient.post(
      '/auth/login',
      {},
      { headers: new AxiosHeaders({ Authorization: 'Bearer expired' }) },
    ),
  );
  assert.equal(notifications, 1);
  unsubscribe();
});
