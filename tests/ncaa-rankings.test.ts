import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { createServer, type ViteDevServer } from 'vite';
import type {
  NcaaRankingPlayer,
  NcaaRankingsResponse,
} from '../src/types/ncaa.ts';
import {
  formatImpactScore,
  getNextRankingOffset,
  getPreviousRankingOffset,
  initialNcaaRankingControls,
  NCAA_RANKINGS_PAGE_SIZE,
  ncaaRankingControlsReducer,
  type NcaaRankingControlsState,
} from '../src/utils/ncaaRankings.ts';

interface LoadedModules {
  RankingsView: React.ComponentType<Record<string, unknown>>;
  getNcaaRankings: (options: Record<string, unknown>) => Promise<NcaaRankingsResponse>;
  apiClient: {
    defaults: {
      adapter?: (config: Record<string, unknown>) => Promise<Record<string, unknown>>;
    };
  };
}

let viteServer: ViteDevServer;
let loadedModules: LoadedModules;

before(async () => {
  viteServer = await createServer({
    appType: 'custom',
    logLevel: 'silent',
    server: { hmr: false, middlewareMode: true },
  });
  const [{ RankingsView }, { getNcaaRankings }, { apiClient }] = await Promise.all([
    viteServer.ssrLoadModule('/src/pages/Rankings.tsx'),
    viteServer.ssrLoadModule('/src/api/ncaa.ts'),
    viteServer.ssrLoadModule('/src/api/client.ts'),
  ]);
  loadedModules = { RankingsView, getNcaaRankings, apiClient } as LoadedModules;
});

after(async () => {
  await viteServer.close();
});

function createPlayer(
  overrides: Partial<NcaaRankingPlayer> = {},
): NcaaRankingPlayer {
  return {
    athlete_id: 4756,
    display_name: 'Jevon Porter',
    season: 2027,
    season_status: 'provisional',
    rank: 1,
    impact_score: 87.53340238,
    impact_percentile: 1,
    eligible: true,
    eligibility_reasons: [],
    position_group: 'Forward',
    raw_positions: ['F'],
    games: 4,
    minutes: 136,
    affiliations: [
      {
        team_id: 100,
        team_name: 'Loyola Marymount',
        conference: 'WCC',
        jersey: '7',
        roster_position: 'F',
        height_inches: 83,
        weight_pounds: 235,
      },
    ],
    confidence: {
      level: 'limited',
      overall_reliability: 0.4,
      minute_reliability: 0.4048,
      shooting_reliability: 0.4,
      provisional: true,
    },
    hidden_gem: {
      qualifies: true,
      provisional: true,
      impact_percentile: 1,
      minimum_conference_percentile: 1,
      ap_program_status: 'no_ap_entry',
      reasons: [],
      disclaimer: 'AP program status is team-level context.',
    },
    ...overrides,
  };
}

function createResponse(
  items: NcaaRankingPlayer[] = [createPlayer()],
  overrides: Partial<NcaaRankingsResponse> = {},
): NcaaRankingsResponse {
  return {
    metadata: {
      methodology_version: 'athena-impact-v0.1.0',
      snapshot_id: 'athena-impact-v0.1.0:2027:test',
      season: 2027,
      season_status: 'provisional',
      data_cutoff: '2026-11-18T20:51:02-05:00',
      eligible_population: 2_680,
      ineligible_population: 2_294,
      percentile_population: 'Eligible athlete-season aggregates.',
      tie_breaking: 'Impact Score descending, then stable athlete ID.',
    },
    items,
    pagination: {
      total: items.length,
      limit: NCAA_RANKINGS_PAGE_SIZE,
      offset: 0,
      has_more: false,
    },
    ...overrides,
  };
}

function renderRankingsView({
  data = createResponse(),
  error = null,
  isLoading = false,
  controls = initialNcaaRankingControls,
  conferenceDraft = '',
}: {
  data?: NcaaRankingsResponse | null;
  error?: string | null;
  isLoading?: boolean;
  controls?: NcaaRankingControlsState;
  conferenceDraft?: string;
} = {}): string {
  return renderToStaticMarkup(
    React.createElement(
      MemoryRouter,
      null,
      React.createElement(loadedModules.RankingsView, {
        data,
        error,
        isLoading,
        controls,
        conferenceDraft,
        onSeasonChange: () => {},
        onHiddenGemsChange: () => {},
        onConferenceDraftChange: () => {},
        onConferenceSubmit: () => {},
        onPositionChange: () => {},
        onPageChange: () => {},
        onClearFilters: () => {},
        onRetry: () => {},
      }),
    ),
  );
}

test('renders real API ranking fields with season-specific player-profile links', () => {
  const html = renderRankingsView();

  assert.match(html, /Jevon Porter/);
  assert.match(html, /Loyola Marymount/);
  assert.match(html, /WCC/);
  assert.match(html, /Forward/);
  assert.match(html, /87\.5/);
  assert.match(html, /#1/);
  assert.match(html, /4 games/);
  assert.match(html, /136 minutes/);
  assert.match(html, /athena-impact-v0\.1\.0/);
  assert.match(html, /href="\/players\/4756\?season=2027"/);
});

test('season, filters, and pagination reset or advance predictably', () => {
  const filtered: NcaaRankingControlsState = {
    season: 2027,
    hiddenGemsOnly: true,
    conference: 'WCC',
    position: 'Forward',
    offset: 50,
  };
  const switched = ncaaRankingControlsReducer(filtered, {
    type: 'seasonChanged',
    season: 2026,
  });
  const positioned = ncaaRankingControlsReducer(switched, {
    type: 'positionChanged',
    position: 'Guard',
  });
  const cleared = ncaaRankingControlsReducer(positioned, {
    type: 'filtersCleared',
  });

  assert.deepEqual(switched, {
    season: 2026,
    hiddenGemsOnly: true,
    conference: '',
    position: 'Forward',
    offset: 0,
  });
  assert.equal(positioned.offset, 0);
  assert.deepEqual(cleared, {
    season: 2026,
    hiddenGemsOnly: false,
    conference: '',
    position: undefined,
    offset: 0,
  });
  assert.equal(getNextRankingOffset(25), 50);
  assert.equal(getPreviousRankingOffset(25), 0);
  assert.equal(getPreviousRankingOffset(0), 0);
});

test('Axios ranking request uses exact backend filter names and forwards abort signal', async () => {
  const requests: Record<string, unknown>[] = [];
  const responseData = createResponse();
  const controller = new AbortController();
  loadedModules.apiClient.defaults.adapter = async (config) => {
    requests.push(config);
    return {
      config,
      data: responseData,
      headers: {},
      status: 200,
      statusText: 'OK',
    };
  };

  const response = await loadedModules.getNcaaRankings({
    season: 2027,
    limit: 25,
    offset: 50,
    eligibleOnly: true,
    hiddenGemsOnly: true,
    conference: '  WCC  ',
    position: 'Forward',
    signal: controller.signal,
  });

  assert.deepEqual(response, responseData);
  assert.equal(requests[0]?.url, '/ncaa/rankings');
  assert.deepEqual(requests[0]?.params, {
    season: 2027,
    limit: 25,
    offset: 50,
    eligible_only: true,
    hidden_gems_only: true,
    conference: 'WCC',
    position: 'Forward',
  });
  assert.equal(requests[0]?.signal, controller.signal);
});

test('shows Hidden Gem and provisional indicators with team-level AP explanation', () => {
  const html = renderRankingsView();

  assert.match(html, /Hidden Gem/);
  assert.match(html, /Provisional/);
  assert.match(html, /2027 rankings are provisional/);
  assert.match(html, /team-level exposure/);
  assert.match(html, /does not establish whether an individual/);
});

test('renders null statistics and unknown positions without fabricated values', () => {
  const html = renderRankingsView({
    data: createResponse([
      createPlayer({
        athlete_id: 99,
        rank: null,
        impact_score: null,
        position_group: 'Unknown',
        raw_positions: [],
        games: null,
        minutes: null,
        affiliations: [],
        hidden_gem: null,
      }),
    ]),
  });

  assert.match(html, /Position unavailable/);
  assert.match(html, /Team unavailable/);
  assert.match(html, /Conference unavailable/);
  assert.match(html, /Unranked/);
  assert.equal(formatImpactScore(null), '—');
  assert.doesNotMatch(html, />0\.0</);
});

test('renders loading, retryable error, and empty result states', () => {
  const loading = renderRankingsView({ data: null, isLoading: true });
  const error = renderRankingsView({
    data: null,
    error: 'The backend could not be reached.',
  });
  const empty = renderRankingsView({ data: createResponse([]) });

  assert.match(loading, /Loading NCAA rankings/);
  assert.match(error, /Unable to load data/);
  assert.match(error, /Retry rankings/);
  assert.match(empty, /No ranked players found/);
});

test('pagination controls reflect API page boundaries', () => {
  const firstPage = renderRankingsView({
    data: createResponse([createPlayer()], {
      pagination: { total: 26, limit: 25, offset: 0, has_more: true },
    }),
  });
  const lastPage = renderRankingsView({
    data: createResponse([createPlayer()], {
      pagination: { total: 26, limit: 25, offset: 25, has_more: false },
    }),
    controls: { ...initialNcaaRankingControls, offset: 25 },
  });

  assert.match(firstPage, /<button[^>]*disabled=""[^>]*>Previous<\/button>/);
  assert.doesNotMatch(firstPage, /<button[^>]*disabled=""[^>]*>Next<\/button>/);
  assert.doesNotMatch(lastPage, /<button[^>]*disabled=""[^>]*>Previous<\/button>/);
  assert.match(lastPage, /<button[^>]*disabled=""[^>]*>Next<\/button>/);
});
