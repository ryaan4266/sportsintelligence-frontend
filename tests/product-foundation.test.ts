import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { createServer, type ViteDevServer } from 'vite';
import { primaryNavigation, protectedRoutes, ROUTES } from '../src/routes.ts';

interface PageModule {
  [exportName: string]: React.ComponentType;
}

let viteServer: ViteDevServer;

before(async () => {
  viteServer = await createServer({
    appType: 'custom',
    logLevel: 'silent',
    server: { hmr: false, middlewareMode: true },
  });
});

after(async () => {
  await viteServer.close();
});

test('product route manifest includes every Phase 0D destination', () => {
  assert.deepEqual(Object.values(ROUTES), [
    '/',
    '/rankings',
    '/breakouts',
    '/players',
    '/players/:athleteId',
    '/compare',
    '/watchlist',
    '/methodology',
    '/login',
    '/register',
    '/account',
  ]);
  assert.deepEqual(protectedRoutes, ['/watchlist', '/account']);
  assert.deepEqual(
    primaryNavigation.map(({ to }) => to),
    ['/rankings', '/breakouts', '/players', '/compare', '/watchlist', '/methodology'],
  );
});

test('read-only demo hides account navigation, watchlist controls, and stored tokens', async (t) => {
  const demo = await createServer({
    appType: 'custom',
    logLevel: 'silent',
    define: { 'import.meta.env.VITE_PUBLIC_ACCOUNTS_ENABLED': JSON.stringify('false') },
    server: { hmr: false, middlewareMode: true },
  });
  t.after(() => demo.close());
  const [{ App }, { AuthProvider }, { WatchlistButton }, { getAccessToken }] =
    await Promise.all([
      demo.ssrLoadModule('/src/App.tsx'),
      demo.ssrLoadModule('/src/contexts/AuthContext.tsx'),
      demo.ssrLoadModule('/src/components/WatchlistButton.tsx'),
      demo.ssrLoadModule('/src/utils/authToken.ts'),
    ]);

  for (const route of [ROUTES.login, ROUTES.register, ROUTES.watchlist, ROUTES.account]) {
    const html = renderToStaticMarkup(
      React.createElement(MemoryRouter, { initialEntries: [route] },
        React.createElement(AuthProvider, null, React.createElement(App)),
      ),
    );
    assert.match(html, /href="\/rankings"/);
    assert.doesNotMatch(html, /href="\/(login|register|watchlist|account)"/);
    assert.doesNotMatch(html, /Loading page/);
  }
  assert.equal(renderToStaticMarkup(React.createElement(WatchlistButton, { athleteId: 1 })), '');

  const previousStorage = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
  const readToken = t.mock.fn(() => 'stale-test-token');
  Object.defineProperty(globalThis, 'sessionStorage', {
    configurable: true,
    value: { getItem: readToken },
  });
  t.after(() => {
    if (previousStorage) Object.defineProperty(globalThis, 'sessionStorage', previousStorage);
    else Reflect.deleteProperty(globalThis, 'sessionStorage');
  });
  assert.equal(getAccessToken(), null);
  assert.equal(readToken.mock.callCount(), 0);
});

const pageCases = [
  [ROUTES.home, '/src/pages/Home.tsx', 'Home', 'Find the players the spotlight may have missed'],
  [ROUTES.rankings, '/src/pages/Rankings.tsx', 'Rankings', 'Hidden Gem Rankings'],
  [ROUTES.breakouts, '/src/pages/Breakouts.tsx', 'Breakouts', 'Breakout Discovery'],
  [ROUTES.players, '/src/pages/PlayerExplorer.tsx', 'PlayerExplorer', 'Player Explorer'],
  [ROUTES.compare, '/src/pages/Compare.tsx', 'Compare', 'Player Comparison'],
  [ROUTES.watchlist, '/src/pages/Watchlist.tsx', 'Watchlist', 'Watchlist'],
  [ROUTES.methodology, '/src/pages/Methodology.tsx', 'Methodology', 'Athena Impact Score Methodology'],
] as const;

for (const [route, modulePath, exportName, expectedHeading] of pageCases) {
  test(`${route} page renders`, async () => {
    const pageModule = await viteServer.ssrLoadModule(modulePath) as PageModule;
    const Page = pageModule[exportName];
    assert.ok(Page);

    let pageElement = React.createElement(Page);
    if (route === ROUTES.watchlist) {
      const [auth, watchlist] = await Promise.all([
        viteServer.ssrLoadModule('/src/contexts/AuthContext.tsx'),
        viteServer.ssrLoadModule('/src/contexts/WatchlistContext.tsx'),
      ]);
      pageElement = React.createElement(
        auth.AuthProvider,
        null,
        React.createElement(watchlist.WatchlistProvider, null, pageElement),
      );
    }
    const html = renderToStaticMarkup(
      React.createElement(MemoryRouter, null, pageElement),
    );

    assert.match(html, new RegExp(expectedHeading));
  });
}
