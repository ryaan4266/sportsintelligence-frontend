import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { createServer, type ViteDevServer } from 'vite';
import type {
  NcaaComparisonPlayer,
  NcaaImpactComponent,
  NcaaPlayerComparisonResponse,
  NcaaPlayerComparisonSelection,
  NcaaPlayerDiscovery,
  NcaaPlayerDiscoveryResponse,
} from '../src/types/ncaa.ts';

interface LoadedModules {
  CompareView: React.ComponentType<Record<string, unknown>>;
  ComparisonResults: React.ComponentType<{ comparison: NcaaPlayerComparisonResponse }>;
  compareNcaaPlayers: (
    selections: NcaaPlayerComparisonSelection[],
    signal?: AbortSignal,
  ) => Promise<NcaaPlayerComparisonResponse>;
  getNcaaComparisonUrlState: (params: URLSearchParams) => {
    selections: NcaaPlayerComparisonSelection[];
    rejectedValues: string[];
  };
  getNcaaComparisonSearchParams: (
    selections: NcaaPlayerComparisonSelection[],
  ) => URLSearchParams;
  getNcaaComparisonPath: (selections: NcaaPlayerComparisonSelection[]) => string;
  isDuplicateNcaaComparisonSelection: (
    selections: NcaaPlayerComparisonSelection[],
    candidate: NcaaPlayerComparisonSelection,
    ignoredIndex?: number | null,
  ) => boolean;
  upsertNcaaComparisonSelection: (
    selections: NcaaPlayerComparisonSelection[],
    candidate: NcaaPlayerComparisonSelection,
    replaceIndex?: number | null,
  ) => NcaaPlayerComparisonSelection[];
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
  const [comparePage, api, client, utilities] = await Promise.all([
    viteServer.ssrLoadModule('/src/pages/Compare.tsx'),
    viteServer.ssrLoadModule('/src/api/ncaa.ts'),
    viteServer.ssrLoadModule('/src/api/client.ts'),
    viteServer.ssrLoadModule('/src/utils/ncaaComparisons.ts'),
  ]);
  modules = {
    CompareView: comparePage.CompareView,
    ComparisonResults: comparePage.ComparisonResults,
    compareNcaaPlayers: api.compareNcaaPlayers,
    getNcaaComparisonUrlState: utilities.getNcaaComparisonUrlState,
    getNcaaComparisonSearchParams: utilities.getNcaaComparisonSearchParams,
    getNcaaComparisonPath: utilities.getNcaaComparisonPath,
    isDuplicateNcaaComparisonSelection:
      utilities.isDuplicateNcaaComparisonSelection,
    upsertNcaaComparisonSelection: utilities.upsertNcaaComparisonSelection,
    apiClient: client.apiClient,
  } as LoadedModules;
});

after(async () => {
  await viteServer.close();
});

const componentDefinitions = [
  ['scoring_rate', 'Points per 40', 0.3],
  ['scoring_efficiency', 'True shooting', 0.15],
  ['playmaking', 'Assists per 40', 0.15],
  ['rebounding', 'Rebounds per 40', 0.15],
  ['steals', 'Steals per 40', 0.1],
  ['blocks', 'Blocks per 40', 0.1],
  ['ball_security', 'Turnovers per 40', 0.05],
] as const;

function createComponents(): NcaaImpactComponent[] {
  return componentDefinitions.map(([key, label, weight], index) => ({
    key,
    label,
    observed: key === 'scoring_efficiency' ? 0.59 : 10 + index,
    baseline: key === 'scoring_efficiency' ? 0.54 : 9 + index,
    stabilized: key === 'scoring_efficiency' ? 0.57 : 9.5 + index,
    reliability: 0.72,
    global_percentile: 0.82 - index * 0.02,
    position_percentile: 0.8 - index * 0.02,
    effective_percentile: 0.815 - index * 0.02,
    weight,
    contribution: weight * (0.815 - index * 0.02),
    direction: key === 'ball_security' ? 'lower' : 'higher',
  }));
}

function createComparisonPlayer(
  index: number,
  overrides: Partial<NcaaComparisonPlayer> = {},
): NcaaComparisonPlayer {
  const athleteId = 100 + index;
  return {
    athlete_id: athleteId,
    display_name: `Player ${index}`,
    season: 2027,
    season_status: 'provisional',
    affiliations: [
      {
        team_id: 200 + index,
        team_name: `School ${index}`,
        conference: index % 2 === 0 ? 'ACC' : 'WCC',
        jersey: String(index),
        roster_position: index % 2 === 0 ? 'G' : 'F',
        height_inches: 72 + index,
        weight_pounds: 180 + index,
      },
    ],
    raw_positions: [index % 2 === 0 ? 'G' : 'F'],
    position_group: index % 2 === 0 ? 'Guard' : 'Forward',
    position_handling: 'mapped_provider_position',
    on_roster: true,
    has_statistics: true,
    statistics: {
      games: 12,
      starts: 10,
      minutes: 300,
      points: 150,
      rebounds: 60,
      offensive_rebounds: 15,
      defensive_rebounds: 45,
      assists: 40,
      steals: 15,
      blocks: 8,
      turnovers: 25,
      fouls: 22,
    },
    per_40: {
      points: 20,
      rebounds: 8,
      offensive_rebounds: 2,
      defensive_rebounds: 6,
      assists: 5.3,
      steals: 2,
      blocks: 1.1,
      turnovers: 3.3,
      fouls: 2.9,
    },
    shooting: {
      field_goals: { made: 55, attempted: 120, percentage: 55 / 120 },
      two_point: { made: 35, attempted: 65, percentage: 35 / 65 },
      three_point: { made: 20, attempted: 55, percentage: 20 / 55 },
      free_throws: { made: 20, attempted: 25, percentage: 0.8 },
      observed_true_shooting: 0.59,
      stabilized_true_shooting: 0.57,
    },
    eligible: true,
    eligibility_reasons: [],
    provisional: true,
    rank: index,
    impact_score: 80 - index,
    impact_percentile: 0.9 - index * 0.02,
    confidence: {
      level: 'moderate',
      overall_reliability: 0.7,
      minute_reliability: 0.6,
      shooting_reliability: 0.65,
      provisional: true,
    },
    components: createComponents(),
    hidden_gem: {
      qualifies: index === 1,
      provisional: true,
      impact_percentile: 0.9,
      minimum_conference_percentile: 0.8,
      ap_program_status: 'no_ap_entry',
      reasons: [],
      disclaimer: 'Team-level context only.',
    },
    methodology_version: 'athena-impact-v0.1.0',
    snapshot_id: `snapshot-${athleteId}-2027`,
    data_cutoff: '2026-11-19T12:00:00Z',
    ...overrides,
  };
}

function createComparison(
  players = [createComparisonPlayer(1), createComparisonPlayer(2)],
  overrides: Partial<NcaaPlayerComparisonResponse> = {},
): NcaaPlayerComparisonResponse {
  return {
    methodology_version: 'athena-impact-v0.1.0',
    same_season: true,
    policy: {
      impact_score_comparison: 'same_season_only',
      universal_winner: 'not_calculated',
      null_handling: 'preserved',
    },
    populations: [
      {
        season: 2027,
        season_status: 'provisional',
        snapshot_id: 'snapshot-2027',
        data_cutoff: '2026-11-19T12:00:00Z',
        eligible_population: 3000,
        ineligible_population: 400,
        percentile_population: 'Eligible athlete-season records.',
      },
    ],
    warnings: [
      'Position percentiles use different peer populations for players in different position groups.',
    ],
    players,
    ...overrides,
  };
}

function createDiscovery(): NcaaPlayerDiscovery {
  const player = createComparisonPlayer(3);
  return {
    athlete_id: player.athlete_id,
    display_name: player.display_name,
    season: player.season,
    season_status: player.season_status,
    rank: player.rank,
    impact_score: player.impact_score,
    impact_percentile: player.impact_percentile,
    eligible: player.eligible,
    eligibility_reasons: player.eligibility_reasons,
    position_group: player.position_group,
    raw_positions: player.raw_positions,
    games: player.statistics?.games ?? null,
    minutes: player.statistics?.minutes ?? null,
    affiliations: player.affiliations,
    confidence: player.confidence,
    hidden_gem: player.hidden_gem,
    has_statistics: true,
    on_roster: true,
  };
}

function createDiscoveryResponse(): NcaaPlayerDiscoveryResponse {
  return {
    methodology_version: 'athena-impact-v0.1.0',
    season: 2027,
    season_status: 'provisional',
    data_cutoff: '2026-11-19T12:00:00Z',
    items: [createDiscovery()],
    pagination: { total: 1, limit: 8, offset: 0, has_more: false },
  };
}

function renderResults(comparison: NcaaPlayerComparisonResponse): string {
  return renderToStaticMarkup(
    React.createElement(
      MemoryRouter,
      null,
      React.createElement(modules.ComparisonResults, { comparison }),
    ),
  );
}

function renderView({
  selections = [
    { athlete_id: 101, season: 2027 as const },
    { athlete_id: 102, season: 2027 as const },
  ],
  comparison = { data: null, error: null, isLoading: false, retry: () => {} },
  searchRequest = { data: null, error: null, isLoading: false, retry: () => {} },
  replaceIndex = null,
  selectionNames = { '101:2027': 'Player 1', '102:2027': 'Player 2' },
  identityResolution = {
    selectionKey: null,
    displayName: null,
    isLoading: false,
    unavailable: false,
  },
}: {
  selections?: NcaaPlayerComparisonSelection[];
  comparison?: Record<string, unknown>;
  searchRequest?: Record<string, unknown>;
  replaceIndex?: number | null;
  selectionNames?: Record<string, string>;
  identityResolution?: Record<string, unknown>;
} = {}): string {
  return renderToStaticMarkup(
    React.createElement(
      MemoryRouter,
      null,
      React.createElement(modules.CompareView, {
        selections,
        rejectedUrlValues: [],
        selectionNames,
        identityResolution,
        selectionMessage: null,
        replaceIndex,
        search: replaceIndex === null ? '' : 'Player',
        searchSeason: 2027,
        searchRequest,
        comparison,
        onSearchChange: () => {},
        onSearchSeasonChange: () => {},
        onSelectPlayer: () => {},
        onRemove: () => {},
        onReplace: () => {},
        onCancelReplace: () => {},
        onSeasonChange: () => {},
      }),
    ),
  );
}

test('two and three player selections are added, replaced, and duplicate-safe', () => {
  const first = { athlete_id: 101, season: 2027 as const };
  const second = { athlete_id: 102, season: 2027 as const };
  const third = { athlete_id: 103, season: 2026 as const };
  const replacement = { athlete_id: 104, season: 2027 as const };

  let selections = modules.upsertNcaaComparisonSelection([], first);
  selections = modules.upsertNcaaComparisonSelection(selections, second);
  assert.deepEqual(selections, [first, second]);
  selections = modules.upsertNcaaComparisonSelection(selections, third);
  assert.deepEqual(selections, [first, second, third]);
  assert.equal(
    modules.isDuplicateNcaaComparisonSelection(selections, second),
    true,
  );
  assert.deepEqual(
    modules.upsertNcaaComparisonSelection(selections, second),
    selections,
  );
  assert.deepEqual(
    modules.upsertNcaaComparisonSelection(selections, replacement, 1),
    [first, replacement, third],
  );
});

test('shareable URL state validates values and supports the same athlete in different seasons', () => {
  const state = modules.getNcaaComparisonUrlState(
    new URLSearchParams(
      'player=101%3A2027&player=101%3A2026&player=bad&player=101%3A2027&player=102%3A2030',
    ),
  );
  assert.deepEqual(state.selections, [
    { athlete_id: 101, season: 2027 },
    { athlete_id: 101, season: 2026 },
  ]);
  assert.deepEqual(state.rejectedValues, ['bad', '101:2027', '102:2030']);
  assert.equal(
    modules.getNcaaComparisonSearchParams(state.selections).toString(),
    'player=101%3A2027&player=101%3A2026',
  );
  assert.equal(
    modules.getNcaaComparisonPath(state.selections),
    '/compare?player=101%3A2027&player=101%3A2026',
  );
});

test('comparison API sends one batched POST and forwards cancellation', async () => {
  const requests: Record<string, unknown>[] = [];
  const controller = new AbortController();
  const response = createComparison();
  modules.apiClient.defaults.adapter = async (config) => {
    requests.push(config);
    return {
      config,
      data: response,
      headers: {},
      status: 200,
      statusText: 'OK',
    };
  };

  const selections = [
    { athlete_id: 101, season: 2027 as const },
    { athlete_id: 102, season: 2027 as const },
  ];
  const result = await modules.compareNcaaPlayers(selections, controller.signal);
  assert.equal(result.players.length, 2);
  assert.equal(requests.length, 1);
  assert.equal(requests[0].url, '/ncaa/player-comparisons');
  assert.equal(requests[0].method, 'post');
  assert.equal(requests[0].signal, controller.signal);
  assert.deepEqual(JSON.parse(requests[0].data as string), { selections });

  await assert.rejects(
    modules.compareNcaaPlayers([selections[0], selections[0]]),
    /2–3 unique athlete-season selections/,
  );
});

test('same-season result renders overview, samples, production, shooting, and all seven components', () => {
  const html = renderResults(createComparison());

  assert.match(html, /Player overview/);
  assert.match(html, /Sample size/);
  assert.match(html, /Statistical production/);
  assert.match(html, /Shooting efficiency/);
  assert.match(html, /Athena Impact/);
  assert.match(html, /Global rank/);
  assert.match(html, /Minute reliability/);
  for (const [, label] of componentDefinitions) {
    assert.match(html, new RegExp(label));
  }
  assert.doesNotMatch(html, /Mixed-season comparison/);
  assert.doesNotMatch(html, /universal winner[^<]*Player/i);
});

test('mixed-season comparison displays separate-population warning without score differences', () => {
  const completedPlayer = createComparisonPlayer(2, {
    season: 2026,
    season_status: 'completed',
    provisional: false,
    snapshot_id: 'snapshot-102-2026',
  });
  const response = createComparison(
    [createComparisonPlayer(1), completedPlayer],
    {
      same_season: false,
      warnings: [
        'Impact Scores, ranks, and percentiles are season-relative and must not be compared directly across seasons.',
      ],
      populations: [
        createComparison().populations[0],
        {
          season: 2026,
          season_status: 'completed',
          snapshot_id: 'snapshot-2026',
          data_cutoff: '2026-04-10T12:00:00Z',
          eligible_population: 4000,
          ineligible_population: 250,
          percentile_population: 'Eligible athlete-season records.',
        },
      ],
    },
  );
  const html = renderResults(response);

  assert.match(html, /Mixed-season comparison/);
  assert.match(html, /not directly comparable across seasons/);
  assert.match(html, /does not calculate a cross-season score difference/);
  assert.match(html, /2025–26 · completed/);
  assert.doesNotMatch(html, /Impact Score difference/);
});

test('missing statistics and roster-only athletes remain unavailable rather than zero', () => {
  const rosterOnly = createComparisonPlayer(2, {
    display_name: 'Roster Only',
    has_statistics: false,
    statistics: null,
    per_40: null,
    shooting: null,
    eligible: false,
    eligibility_reasons: ['no_season_statistics'],
    rank: null,
    impact_score: null,
    impact_percentile: null,
    confidence: null,
    components: [],
    hidden_gem: null,
  });
  const missingShooting = createComparisonPlayer(1, {
    shooting: {
      ...createComparisonPlayer(1).shooting!,
      three_point: { made: null, attempted: null, percentage: null },
    },
  });
  const html = renderResults(
    createComparison([missingShooting, rosterOnly], {
      warnings: [
        'Roster-only athletes have no statistical or scoring comparison.',
      ],
    }),
  );

  assert.match(html, /Roster-only athlete/);
  assert.match(html, /Missing values remain unavailable/);
  assert.match(html, /Makes\/attempts unavailable/);
  assert.match(html, /Unavailable/);
  assert.doesNotMatch(html, /Roster Only[\s\S]{0,200}>0(?:\.0)?</);
});

test('search replacement, loading, incomplete, and error states are explicit', () => {
  const searchHtml = renderView({
    replaceIndex: 0,
    searchRequest: {
      data: createDiscoveryResponse(),
      error: null,
      isLoading: false,
      retry: () => {},
    },
  });
  const loadingHtml = renderView({
    comparison: { data: null, error: null, isLoading: true, retry: () => {} },
  });
  const errorHtml = renderView({
    comparison: {
      data: null,
      error: 'The backend could not be reached.',
      isLoading: false,
      retry: () => {},
    },
  });
  const incompleteHtml = renderView({
    selections: [{ athlete_id: 101, season: 2027 }],
  });

  assert.match(searchHtml, /Replace selection 1/);
  assert.match(searchHtml, /Use this player/);
  assert.match(loadingHtml, /Building player comparison/);
  assert.match(errorHtml, /Unable to load data/);
  assert.match(errorHtml, /Retry comparison/);
  assert.match(incompleteHtml, /Select at least two players/);
});

test('a lone URL selection resolves its player name with safe loading and failure states', () => {
  const selections = [{ athlete_id: 101, season: 2027 as const }];
  const loadingHtml = renderView({
    selections,
    selectionNames: {},
    identityResolution: {
      selectionKey: '101:2027',
      displayName: null,
      isLoading: true,
      unavailable: false,
    },
  });
  const resolvedHtml = renderView({
    selections,
    selectionNames: {},
    identityResolution: {
      selectionKey: '101:2027',
      displayName: 'Resolved Player',
      isLoading: false,
      unavailable: false,
    },
  });
  const unavailableHtml = renderView({
    selections,
    selectionNames: {},
    identityResolution: {
      selectionKey: '101:2027',
      displayName: null,
      isLoading: false,
      unavailable: true,
    },
  });

  assert.match(loadingHtml, /Resolving player/);
  assert.match(loadingHtml, /Loading athlete #101 for 2026–27/);
  assert.doesNotMatch(loadingHtml, />Athlete #101</);
  assert.match(resolvedHtml, /Resolved Player/);
  assert.doesNotMatch(resolvedHtml, />Athlete #101</);
  assert.match(unavailableHtml, /Player name unavailable/);
  assert.match(unavailableHtml, /Athlete #101/);
});
