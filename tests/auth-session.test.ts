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
  modules = await server.ssrLoadModule('/src/api/client.ts');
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
