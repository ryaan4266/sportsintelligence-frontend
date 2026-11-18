import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createServer, type ViteDevServer } from 'vite';
import {
  dateInToronto,
  gameDetailPath,
  gameSituation,
  gameState,
  groupGames,
  isIsoDate,
  shiftIsoDate,
} from '../src/utils/gameCentre.ts';
import type { GameCentreGame } from '../src/types/sports.ts';

let viteServer: ViteDevServer;
let loadedApi: {
  getGameCentre: (options: Record<string, unknown>) => Promise<unknown>;
  getProviderGame: (id: string, date: string, timezone?: string) => Promise<unknown>;
  apiClient: { defaults: { adapter?: (config: Record<string, unknown>) => Promise<Record<string, unknown>> } };
};

before(async () => {
  viteServer = await createServer({
    appType: 'custom',
    logLevel: 'silent',
    server: { hmr: false, middlewareMode: true },
  });
  const [{ getGameCentre, getProviderGame }, { apiClient }] = await Promise.all([
    viteServer.ssrLoadModule('/src/api/sports.ts'),
    viteServer.ssrLoadModule('/src/api/client.ts'),
  ]);
  loadedApi = { getGameCentre, getProviderGame, apiClient };
});

after(async () => { await viteServer.close(); });

function game(overrides: Partial<GameCentreGame> = {}): GameCentreGame {
  return {
    id: null,
    provider: 'balldontlie',
    provider_external_id: '900',
    game_date: '2026-11-15T00:00:00Z',
    status: 'scheduled',
    period: 0,
    clock: null,
    is_postponed: false,
    home_score: null,
    away_score: null,
    home_team: { id: null, external_id: '10', name: 'Raptors', city: 'Toronto', abbreviation: 'TOR' },
    away_team: { id: null, external_id: '20', name: 'Celtics', city: 'Boston', abbreviation: 'BOS' },
    last_refreshed_at: '2026-11-14T18:00:00Z',
    data_source: 'provider',
    ...overrides,
  };
}

test('uses Toronto calendar boundaries instead of the browser timezone', () => {
  assert.equal(dateInToronto(new Date('2026-11-14T03:30:00Z')), '2026-11-13');
  assert.equal(dateInToronto(new Date('2026-11-14T05:30:00Z')), '2026-11-14');
  assert.equal(shiftIsoDate('2026-12-31', 1), '2027-01-01');
  assert.equal(shiftIsoDate('2027-01-01', -1), '2026-12-31');
});

test('validates real calendar dates for custom date selection', () => {
  assert.equal(isIsoDate('2026-11-14'), true);
  assert.equal(isIsoDate('2026-02-30'), false);
  assert.equal(isIsoDate('11/14/2026'), false);
  assert.equal(isIsoDate(null), false);
});

test('labels scheduled, live, missing-clock, overtime, final, and postponed games', () => {
  assert.equal(gameSituation(game()), 'Scheduled');
  assert.equal(gameSituation(game({ status: 'in_progress', period: 3, clock: '02:41' })), 'Q3 · 02:41');
  assert.equal(gameSituation(game({ status: 'in_progress', period: 4, clock: null })), 'Q4');
  assert.equal(gameSituation(game({ status: 'in_progress', period: 5, clock: '01:04' })), '1OT · 01:04');
  assert.equal(gameSituation(game({ status: 'completed', period: 6 })), 'Final · 2OT');
  assert.equal(gameSituation(game({ status: 'postponed', is_postponed: true })), 'Postponed');
});

test('groups game cards into stable display sections', () => {
  const games = [
    game({ provider_external_id: 'scheduled' }),
    game({ provider_external_id: 'live', status: 'in_progress' }),
    game({ provider_external_id: 'final', status: 'completed' }),
    game({ provider_external_id: 'postponed', status: 'postponed', is_postponed: true }),
  ];
  const grouped = groupGames(games);

  assert.equal(grouped.live[0].provider_external_id, 'live');
  assert.equal(grouped.scheduled[0].provider_external_id, 'scheduled');
  assert.equal(grouped.final[0].provider_external_id, 'final');
  assert.equal(grouped.postponed[0].provider_external_id, 'postponed');
  assert.equal(gameState(games[1]), 'live');
});

test('provider games link to real provider detail and database games retain compatibility', () => {
  assert.equal(
    gameDetailPath(game({ provider_external_id: 'provider/900' }), '2026-11-14'),
    '/games/provider/provider%2F900?date=2026-11-14&timezone=America%2FToronto',
  );
  assert.equal(gameDetailPath(game({ id: 42, provider_external_id: null }), '2026-11-14'), '/games/42');
});

test('Game Centre API sends the date, timezone, and pagination contract', async () => {
  const requests: Record<string, unknown>[] = [];
  const responseData = {
    date: '2026-11-14', timezone: 'America/Toronto', season: 2026,
    season_label: '2026-27', items: [], total: 0, limit: 12, offset: 24,
    refreshed_at: null, is_stale: false, refresh_interval_seconds: 90, warning: null,
  };
  loadedApi.apiClient.defaults.adapter = async (config) => {
    requests.push(config);
    return { config, data: responseData, headers: {}, status: 200, statusText: 'OK' };
  };

  const result = await loadedApi.getGameCentre({
    date: '2026-11-14', timezone: 'America/Toronto', limit: 12, offset: 24,
  });

  assert.deepEqual(result, responseData);
  assert.equal(requests[0].url, '/games/centre');
  assert.deepEqual(requests[0].params, {
    date: '2026-11-14', timezone: 'America/Toronto', limit: 12, offset: 24,
  });
});
