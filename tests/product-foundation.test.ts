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
    ['/rankings', '/players', '/compare', '/watchlist', '/methodology'],
  );
});

const pageCases = [
  [ROUTES.home, '/src/pages/Home.tsx', 'Home', 'Find the players the spotlight may have missed'],
  [ROUTES.rankings, '/src/pages/Rankings.tsx', 'Rankings', 'Hidden Gem Rankings'],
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

    const html = renderToStaticMarkup(
      React.createElement(
        MemoryRouter,
        null,
        React.createElement(Page),
      ),
    );

    assert.match(html, new RegExp(expectedHeading));
  });
}
