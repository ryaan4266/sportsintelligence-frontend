import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { createServer, type ViteDevServer } from 'vite';
import type { NcaaWatchlistEntry, NcaaWatchlistResponse } from '../src/types/watchlist.ts';

let server: ViteDevServer;
let modules: Record<string, any>;

before(async () => {
  server = await createServer({
    appType: 'custom',
    logLevel: 'silent',
    server: { hmr: false, middlewareMode: true },
  });
  const [page, api, client, auth, context] = await Promise.all([
    server.ssrLoadModule('/src/pages/Watchlist.tsx'),
    server.ssrLoadModule('/src/api/watchlist.ts'),
    server.ssrLoadModule('/src/api/client.ts'),
    server.ssrLoadModule('/src/contexts/AuthContext.tsx'),
    server.ssrLoadModule('/src/contexts/WatchlistContext.tsx'),
  ]);
  modules = { ...page, ...api, ...client, ...auth, ...context };
});

after(async () => {
  await server.close();
});

function entry(overrides: Partial<NcaaWatchlistEntry> = {}): NcaaWatchlistEntry {
  return {
    athlete_id: 42,
    display_name: 'Saved Prospect',
    saved_at: '2026-12-10T12:00:00Z',
    season: 2027,
    teams: [{ team_id: 7, team_name: 'Example State' }],
    breakout_summary: {
      season: 2027,
      evaluation_cutoff: '2026-12-09T23:59:59Z',
      eligibility_status: 'ELIGIBLE',
      eligibility_class: 'priority',
      score_status: 'SCORED',
      score: 91.4,
      rank: 8,
      tier: 'PRIORITY_REVIEW',
      confidence: { value: 0.55, level: 'high', provisional: false },
      provisional: false,
    },
    ...overrides,
  };
}

function wrap(element: React.ReactElement): React.ReactElement {
  return React.createElement(
    MemoryRouter,
    { initialEntries: ['/watchlist'] },
    React.createElement(
      modules.AuthProvider,
      null,
      React.createElement(modules.WatchlistProvider, null, element),
    ),
  );
}

test('watchlist renders saved player, current summary, profile action, and null score safely', () => {
  const html = renderToStaticMarkup(
    wrap(
      React.createElement(modules.WatchlistView, {
        entries: [entry(), entry({ athlete_id: 43, display_name: 'No Score', breakout_summary: null })],
        season: 2027,
        isLoading: false,
        error: null,
        breakoutUnavailable: false,
        onSeasonChange() {},
        onRetry() {},
      }),
    ),
  );
  assert.match(html, /My Watchlist/);
  assert.match(html, /Saved Prospect/);
  assert.match(html, /Example State/);
  assert.match(html, /91\.4/);
  assert.match(html, /Open profile/);
  assert.match(html, /aria-label="Save Saved Prospect to watchlist"/);
  assert.match(html, /aria-label="Save No Score to watchlist"/);
  assert.match(html, /No Score/);
  assert.match(html, /insufficient for this season/i);
  assert.doesNotMatch(html, />0\.0</);
  assert.doesNotMatch(html, /Historical demo snapshot/);
});

test('watchlist labels a historical demo summary with its UTC cutoff', () => {
  const demoEntry = entry();
  demoEntry.breakout_summary!.is_demo_snapshot = true;
  demoEntry.breakout_summary!.evaluation_cutoff = '2026-12-13T23:59:59.999999Z';
  const html = renderToStaticMarkup(
    wrap(
      React.createElement(modules.WatchlistView, {
        entries: [demoEntry],
        season: 2027,
        isLoading: false,
        error: null,
        breakoutUnavailable: false,
        onSeasonChange() {},
        onRetry() {},
      }),
    ),
  );

  assert.match(html, /Historical demo snapshot/);
  assert.match(html, /Evaluation cutoff <time [^>]+>Dec 13, 2026 UTC<\/time>/);
  assert.doesNotMatch(html, /Latest stored game|current evidence/);
});

test('watchlist renders loading, retryable error, empty, and breakout outage states', () => {
  const common = {
    entries: [],
    season: 2027,
    onSeasonChange() {},
    onRetry() {},
  };
  const loading = renderToStaticMarkup(
    React.createElement(modules.WatchlistView, {
      ...common,
      isLoading: true,
      error: null,
      breakoutUnavailable: false,
    }),
  );
  assert.match(loading, /Loading your saved NCAA players/);
  const error = renderToStaticMarkup(
    React.createElement(modules.WatchlistView, {
      ...common,
      isLoading: false,
      error: 'Request failed',
      breakoutUnavailable: false,
    }),
  );
  assert.match(error, /Retry watchlist/);
  const empty = renderToStaticMarkup(
    React.createElement(modules.WatchlistView, {
      ...common,
      isLoading: false,
      error: null,
      breakoutUnavailable: true,
    }),
  );
  assert.match(empty, /No saved players/);
  assert.match(empty, /No saves were lost/);
});

test('watchlist API uses authenticated owner-free conventional routes', async () => {
  const requests: Record<string, any>[] = [];
  const page: NcaaWatchlistResponse = {
    season: 2027,
    breakout_status: 'available',
    items: [entry()],
    pagination: { total: 1, limit: 50, offset: 0, has_more: false },
  };
  modules.apiClient.defaults.adapter = async (config: Record<string, any>) => {
    requests.push(config);
    const data = config.method === 'get' ? page : {
      athlete_id: 42,
      saved: true,
      saved_at: '2026-12-10T12:00:00Z',
    };
    return { config, data, headers: {}, status: 200, statusText: 'OK' };
  };

  await modules.getNcaaWatchlist({ season: 2027, limit: 50, offset: 0 });
  await modules.saveNcaaWatchlistPlayer(42);
  await modules.removeNcaaWatchlistPlayer(42);
  assert.deepEqual(
    requests.map(({ method, url }) => [method, url]),
    [
      ['get', '/ncaa/watchlist'],
      ['put', '/ncaa/watchlist/42'],
      ['delete', '/ncaa/watchlist/42'],
    ],
  );
  assert.deepEqual(requests[0].params, { season: 2027, limit: 50, offset: 0 });
  assert.equal(requests.some(({ params }) => params?.owner_id !== undefined), false);
});
