import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { createServer, type ViteDevServer } from 'vite';
import type { NcaaMethodologyResponse } from '../src/types/ncaa.ts';

interface LoadedModules {
  Home: React.ComponentType;
  MethodologyView: React.ComponentType<Record<string, unknown>>;
  getNcaaMethodology: (signal?: AbortSignal) => Promise<NcaaMethodologyResponse>;
  getNcaaRankingControlsFromSearchParams: (params: URLSearchParams) => Record<string, unknown>;
  getNcaaRankingSearchParams: (controls: Record<string, unknown>) => URLSearchParams;
  getNcaaPlayerControlsFromSearchParams: (params: URLSearchParams) => Record<string, unknown>;
  getNcaaPlayerSearchParams: (controls: Record<string, unknown>) => URLSearchParams;
  getNcaaPlayerProfilePath: (athleteId: number, season: 2026 | 2027, returnTo?: string) => string;
  getSafeDiscoveryReturnPath: (value: string | null) => string | null;
  apiClient: {
    defaults: {
      adapter?: (config: Record<string, unknown>) => Promise<Record<string, unknown>>;
    };
  };
}

let viteServer: ViteDevServer;
let modules: LoadedModules;

before(async () => {
  viteServer = await createServer({
    appType: 'custom',
    logLevel: 'silent',
    server: { hmr: false, middlewareMode: true },
  });
  const [home, methodology, api, client, rankings, players] = await Promise.all([
    viteServer.ssrLoadModule('/src/pages/Home.tsx'),
    viteServer.ssrLoadModule('/src/pages/Methodology.tsx'),
    viteServer.ssrLoadModule('/src/api/ncaa.ts'),
    viteServer.ssrLoadModule('/src/api/client.ts'),
    viteServer.ssrLoadModule('/src/utils/ncaaRankings.ts'),
    viteServer.ssrLoadModule('/src/utils/ncaaPlayers.ts'),
  ]);
  modules = {
    Home: home.Home,
    MethodologyView: methodology.MethodologyView,
    getNcaaMethodology: api.getNcaaMethodology,
    getNcaaRankingControlsFromSearchParams: rankings.getNcaaRankingControlsFromSearchParams,
    getNcaaRankingSearchParams: rankings.getNcaaRankingSearchParams,
    getNcaaPlayerControlsFromSearchParams: players.getNcaaPlayerControlsFromSearchParams,
    getNcaaPlayerSearchParams: players.getNcaaPlayerSearchParams,
    getNcaaPlayerProfilePath: players.getNcaaPlayerProfilePath,
    getSafeDiscoveryReturnPath: players.getSafeDiscoveryReturnPath,
    apiClient: client.apiClient,
  } as LoadedModules;
});

after(async () => {
  await viteServer.close();
});

const methodologyResponse: NcaaMethodologyResponse = {
  methodology_version: 'athena-impact-v0.1.0',
  components: [
    { key: 'points_per_40', label: 'Points per 40', weight: 0.3, direction: 'higher' },
    { key: 'scoring_efficiency', label: 'Stabilized true shooting', weight: 0.15, direction: 'higher' },
    { key: 'assists_per_40', label: 'Assists per 40', weight: 0.15, direction: 'higher' },
    { key: 'rebounds_per_40', label: 'Rebounds per 40', weight: 0.15, direction: 'higher' },
    { key: 'steals_per_40', label: 'Steals per 40', weight: 0.1, direction: 'higher' },
    { key: 'blocks_per_40', label: 'Blocks per 40', weight: 0.1, direction: 'higher' },
    { key: 'turnovers_per_40', label: 'Turnovers per 40', weight: 0.05, direction: 'lower' },
  ],
  minute_stabilization: 200,
  shooting_possession_stabilization: 50,
  global_percentile_weight: 0.75,
  position_percentile_weight: 0.25,
  percentile_population: 'Eligible athlete-season records with the component available.',
  tie_breaking: 'Impact Score descending, then stable athlete ID.',
  eligibility: [
    { season: 2026, minimum_games: 10, minimum_minutes: 200, status: 'completed' },
    { season: 2027, minimum_games: 3, minimum_minutes: 60, status: 'provisional' },
  ],
  available_seasons: [
    { season: 2026, label: '2025–26', is_current: false, status: 'completed', data_cutoff: '2026-04-10T00:00:00Z' },
    { season: 2027, label: '2026–27', is_current: true, status: 'provisional', data_cutoff: '2026-11-18T00:00:00Z' },
  ],
  hidden_gem_impact_percentile: 0.9,
  hidden_gem_conference_percentile: 0.75,
  ap_visibility_disclaimer: 'AP program context is team-level evidence and does not measure individual scouting attention.',
};

test('ranking and player discovery URL state round-trips all supported controls', () => {
  const rankingControls = modules.getNcaaRankingControlsFromSearchParams(
    new URLSearchParams('season=2026&hidden_gems=true&conference=WCC&position=Forward&offset=51'),
  );
  assert.deepEqual(rankingControls, {
    season: 2026,
    hiddenGemsOnly: true,
    conference: 'WCC',
    position: 'Forward',
    offset: 50,
  });
  assert.equal(
    modules.getNcaaRankingSearchParams(rankingControls).toString(),
    'season=2026&hidden_gems=true&conference=WCC&position=Forward&offset=50',
  );

  const playerControls = modules.getNcaaPlayerControlsFromSearchParams(
    new URLSearchParams('season=2027&search=Porter&conference=WCC&position=Unknown&offset=49'),
  );
  assert.deepEqual(playerControls, {
    season: 2027,
    search: 'Porter',
    conference: 'WCC',
    position: 'Unknown',
    offset: 48,
  });
  assert.equal(
    modules.getNcaaPlayerSearchParams(playerControls).toString(),
    'season=2027&search=Porter&conference=WCC&position=Unknown&offset=48',
  );
});

test('invalid query values fall back safely and discovery return paths cannot redirect externally', () => {
  assert.deepEqual(
    modules.getNcaaRankingControlsFromSearchParams(
      new URLSearchParams('season=2030&position=Wing&offset=-1'),
    ),
    {
      season: 2027,
      hiddenGemsOnly: false,
      conference: '',
      position: undefined,
      offset: 0,
    },
  );
  assert.equal(
    modules.getSafeDiscoveryReturnPath('/rankings?season=2026&offset=25'),
    '/rankings?season=2026&offset=25',
  );
  assert.equal(
    modules.getSafeDiscoveryReturnPath('/players?season=2027&search=Porter'),
    '/players?season=2027&search=Porter',
  );
  assert.equal(
    modules.getSafeDiscoveryReturnPath('/breakouts?season=2027&confidence=high'),
    '/breakouts?season=2027&confidence=high',
  );
  assert.equal(modules.getSafeDiscoveryReturnPath('https://example.com/rankings'), null);
  assert.equal(modules.getSafeDiscoveryReturnPath('//example.com/players'), null);
  assert.equal(modules.getSafeDiscoveryReturnPath('/compare'), null);
});

test('profile links preserve the exact validated discovery location', () => {
  const returnTo = '/players?season=2027&search=Porter&conference=WCC&offset=24';
  const profilePath = modules.getNcaaPlayerProfilePath(4756, 2027, returnTo);
  const url = new URL(profilePath, 'https://athena.local');
  assert.equal(url.pathname, '/players/4756');
  assert.equal(url.searchParams.get('season'), '2027');
  assert.equal(url.searchParams.get('from'), returnTo);
});

test('homepage advertises live discovery paths without obsolete coming-soon claims', () => {
  const html = renderToStaticMarkup(
    React.createElement(MemoryRouter, null, React.createElement(modules.Home)),
  );
  assert.match(html, /View live rankings/);
  assert.match(html, /Search players/);
  assert.match(html, /athena-impact-v0\.1\.0/);
  assert.match(html, /provisional 2027 season/);
  assert.doesNotMatch(html, /NCAA data is not connected|coming soon/i);
});

test('methodology renders live versioned weights, eligibility, and the AP limitation', () => {
  const html = renderToStaticMarkup(
    React.createElement(
      MemoryRouter,
      null,
      React.createElement(modules.MethodologyView, {
        methodology: methodologyResponse,
        error: null,
        isLoading: false,
        onRetry: () => {},
      }),
    ),
  );
  assert.match(html, /athena-impact-v0\.1\.0/);
  assert.match(html, /Points per 40/);
  assert.match(html, /30%/);
  assert.match(html, /2026–27/);
  assert.match(html, /Provisional/);
  assert.match(html, /does not measure individual scouting attention/);
  assert.match(html, /Missing values are not converted to zeros/);
});

test('methodology request uses the read-only endpoint and forwards cancellation', async () => {
  const requests: Record<string, unknown>[] = [];
  const controller = new AbortController();
  modules.apiClient.defaults.adapter = async (config) => {
    requests.push(config);
    return {
      config,
      data: methodologyResponse,
      headers: {},
      status: 200,
      statusText: 'OK',
    };
  };

  const response = await modules.getNcaaMethodology(controller.signal);
  assert.equal(response.methodology_version, 'athena-impact-v0.1.0');
  assert.equal(requests.length, 1);
  assert.equal(requests[0].url, '/ncaa/methodology');
  assert.equal(requests[0].method, 'get');
  assert.equal(requests[0].signal, controller.signal);
});
