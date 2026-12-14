import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { createServer, type ViteDevServer } from 'vite';
import type {
  NcaaImpactComponent,
  NcaaPlayerDetail,
  NcaaPlayerDiscovery,
  NcaaPlayerDiscoveryResponse,
  NcaaPlayerProfileBundle,
} from '../src/types/ncaa.ts';

interface NcaaPlayerControlsState {
  season: 2026 | 2027;
  search: string;
  conference: string;
  position: 'Guard' | 'Forward' | 'Center' | 'Unknown' | undefined;
  offset: number;
}

type ControlsAction =
  | { type: 'seasonChanged'; season: 2026 | 2027 }
  | { type: 'searchChanged'; search: string }
  | { type: 'pageChanged'; offset: number };

const NCAA_PLAYER_PAGE_SIZE = 24;

interface LoadedModules {
  PlayerExplorerView: React.ComponentType<Record<string, unknown>>;
  PlayerProfileView: React.ComponentType<Record<string, unknown>>;
  getNcaaPlayers: (options: Record<string, unknown>) => Promise<NcaaPlayerDiscoveryResponse>;
  getNcaaPlayerDetail: (
    athleteId: number,
    season: number,
    signal?: AbortSignal,
  ) => Promise<NcaaPlayerDetail>;
  initialNcaaPlayerControls: NcaaPlayerControlsState;
  ncaaPlayerControlsReducer: (
    state: NcaaPlayerControlsState,
    action: ControlsAction,
  ) => NcaaPlayerControlsState;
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
  const [explorer, profile, api, client, utilities] = await Promise.all([
    viteServer.ssrLoadModule('/src/pages/PlayerExplorer.tsx'),
    viteServer.ssrLoadModule('/src/pages/PlayerDetail.tsx'),
    viteServer.ssrLoadModule('/src/api/ncaa.ts'),
    viteServer.ssrLoadModule('/src/api/client.ts'),
    viteServer.ssrLoadModule('/src/utils/ncaaPlayers.ts'),
  ]);
  modules = {
    PlayerExplorerView: explorer.PlayerExplorerView,
    PlayerProfileView: profile.PlayerProfileView,
    getNcaaPlayers: api.getNcaaPlayers,
    getNcaaPlayerDetail: api.getNcaaPlayerDetail,
    initialNcaaPlayerControls: utilities.initialNcaaPlayerControls,
    ncaaPlayerControlsReducer: utilities.ncaaPlayerControlsReducer,
    apiClient: client.apiClient,
  } as LoadedModules;
});

after(async () => {
  await viteServer.close();
});

function createDiscovery(
  overrides: Partial<NcaaPlayerDiscovery> = {},
): NcaaPlayerDiscovery {
  return {
    athlete_id: 4756,
    display_name: 'Jevon Porter',
    season: 2027,
    season_status: 'provisional',
    rank: 1,
    impact_score: 87.5,
    impact_percentile: 0.99,
    eligible: true,
    eligibility_reasons: [],
    position_group: 'Forward',
    raw_positions: ['F'],
    games: 5,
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
      minute_reliability: 0.4,
      shooting_reliability: 0.42,
      provisional: true,
    },
    hidden_gem: {
      qualifies: true,
      provisional: true,
      impact_percentile: 0.99,
      minimum_conference_percentile: 0.95,
      ap_program_status: 'no_ap_entry',
      reasons: [],
      disclaimer: 'AP program status is team-level context.',
    },
    has_statistics: true,
    on_roster: true,
    ...overrides,
  };
}

function createDiscoveryResponse(
  items: NcaaPlayerDiscovery[] = [createDiscovery()],
  overrides: Partial<NcaaPlayerDiscoveryResponse> = {},
): NcaaPlayerDiscoveryResponse {
  return {
    methodology_version: 'athena-impact-v0.1.0',
    season: 2027,
    season_status: 'provisional',
    data_cutoff: '2026-11-18T20:51:02-05:00',
    items,
    pagination: {
      total: items.length,
      limit: NCAA_PLAYER_PAGE_SIZE,
      offset: 0,
      has_more: false,
    },
    ...overrides,
  };
}

const componentDefinitions = [
  ['points_per_40', 'Points per 40', 0.3],
  ['scoring_efficiency', 'Stabilized true shooting', 0.15],
  ['assists_per_40', 'Assists per 40', 0.15],
  ['rebounds_per_40', 'Rebounds per 40', 0.15],
  ['steals_per_40', 'Steals per 40', 0.1],
  ['blocks_per_40', 'Blocks per 40', 0.1],
  ['turnovers_per_40', 'Turnovers per 40', 0.05],
] as const;

function createComponents(): NcaaImpactComponent[] {
  return componentDefinitions.map(([key, label, weight]) => ({
    key,
    label,
    observed: key === 'scoring_efficiency' ? 0.61 : 18.2,
    baseline: key === 'scoring_efficiency' ? 0.55 : 12.4,
    stabilized: key === 'scoring_efficiency' ? 0.58 : 15.1,
    reliability: 0.6,
    global_percentile: 0.9,
    position_percentile: 0.88,
    effective_percentile: 0.895,
    weight,
    contribution: weight * 0.895,
    direction: key === 'turnovers_per_40' ? 'lower' : 'higher',
  }));
}

function createDetail(overrides: Partial<NcaaPlayerDetail> = {}): NcaaPlayerDetail {
  return {
    athlete_id: 4756,
    display_name: 'Jevon Porter',
    first_name: 'Jevon',
    last_name: 'Porter',
    season: 2027,
    season_status: 'provisional',
    affiliations: createDiscovery().affiliations,
    raw_positions: ['F'],
    position_group: 'Forward',
    position_handling: 'mapped_provider_position',
    on_roster: true,
    has_statistics: true,
    statistics: {
      games: 5,
      minutes: 136,
      points: 92,
      rebounds: 48,
      assists: 18,
      steals: 7,
      blocks: 6,
      turnovers: 11,
      field_goals_attempted: 64,
      free_throws_attempted: 28,
      observed_true_shooting: 0.602,
    },
    eligible: true,
    eligibility_reasons: [],
    rank: 1,
    impact_score: 87.5,
    impact_percentile: 0.99,
    confidence: createDiscovery().confidence,
    components: createComponents(),
    hidden_gem: createDiscovery().hidden_gem,
    ap_context: {
      program_status: 'no_ap_entry',
      appeared_in_top_25: false,
      teams: [
        {
          team_id: 100,
          team_name: 'Loyola Marymount',
          entries: 0,
          best_rank: null,
          null_rank_entries: 0,
        },
      ],
      disclaimer: 'AP program status does not establish individual player attention.',
    },
    methodology_version: 'athena-impact-v0.1.0',
    snapshot_id: 'athena-impact-v0.1.0:2027:test',
    data_cutoff: '2026-11-18T20:51:02-05:00',
    ...overrides,
  };
}

function createBundle(selected = createDetail()): NcaaPlayerProfileBundle {
  return {
    selected,
    seasons: [
      selected,
      createDetail({
        season: 2026,
        season_status: 'completed',
        affiliations: [
          {
            ...selected.affiliations[0],
            team_id: 90,
            team_name: 'New Mexico',
            conference: 'Mountain West',
          },
        ],
      }),
    ],
    historyStatus: 'available',
  };
}

function renderExplorer({
  data = createDiscoveryResponse(),
  error = null,
  isLoading = false,
  controls = modules.initialNcaaPlayerControls,
}: {
  data?: NcaaPlayerDiscoveryResponse | null;
  error?: string | null;
  isLoading?: boolean;
  controls?: NcaaPlayerControlsState;
} = {}): string {
  return renderToStaticMarkup(
    React.createElement(
      MemoryRouter,
      null,
      React.createElement(modules.PlayerExplorerView, {
        data,
        error,
        isLoading,
        controls,
        conferenceDraft: controls.conference,
        onSeasonChange: () => {},
        onSearchChange: () => {},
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

function renderProfile({
  bundle = createBundle(),
  error = null,
  isLoading = false,
}: {
  bundle?: NcaaPlayerProfileBundle | null;
  error?: string | null;
  isLoading?: boolean;
} = {}): string {
  return renderToStaticMarkup(
    React.createElement(
      MemoryRouter,
      null,
      React.createElement(modules.PlayerProfileView, {
        bundle,
        error,
        isLoading,
        selectedSeason: 2027,
        onSeasonChange: () => {},
        onRetry: () => {},
        watchlistAction: (player: NcaaPlayerDetail) =>
          React.createElement(
            'button',
            { 'aria-label': `Save ${player.display_name} to watchlist` },
            'Save player',
          ),
      }),
    ),
  );
}

test('player explorer renders real data, profile navigation, and provisional status', () => {
  const html = renderExplorer();

  assert.match(html, /Jevon Porter/);
  assert.match(html, /Loyola Marymount/);
  assert.match(html, /WCC/);
  assert.match(html, /87\.5/);
  assert.match(html, /Hidden Gem/);
  assert.match(html, /Provisional/);
  assert.match(html, /href="\/players\/4756\?season=2027"/);
  assert.match(html, /not a complete directory/);
});

test('player profile gives its watchlist action the canonical player name', () => {
  const html = renderProfile();

  assert.match(html, /aria-label="Save Jevon Porter to watchlist"/);
});

test('search, filtering, season changes, and pagination reset predictably', () => {
  const initial: NcaaPlayerControlsState = {
    season: 2027,
    search: 'Porter',
    conference: 'WCC',
    position: 'Forward',
    offset: 48,
  };
  const searched = modules.ncaaPlayerControlsReducer(initial, {
    type: 'searchChanged',
    search: 'Jevon',
  });
  const switched = modules.ncaaPlayerControlsReducer(initial, {
    type: 'seasonChanged',
    season: 2026,
  });
  const paged = modules.ncaaPlayerControlsReducer(initial, {
    type: 'pageChanged',
    offset: -24,
  });

  assert.equal(searched.offset, 0);
  assert.equal(switched.season, 2026);
  assert.equal(switched.conference, '');
  assert.equal(switched.offset, 0);
  assert.equal(paged.offset, 0);
});

test('player API requests use Phase 3C parameters and forward cancellation', async () => {
  const requests: Record<string, unknown>[] = [];
  const discovery = createDiscoveryResponse();
  const detail = createDetail();
  const controller = new AbortController();
  modules.apiClient.defaults.adapter = async (config) => {
    requests.push(config);
    return {
      config,
      data: String(config.url).includes('/4756') ? detail : discovery,
      headers: {},
      status: 200,
      statusText: 'OK',
    };
  };

  await modules.getNcaaPlayers({
    season: 2027,
    limit: 24,
    offset: 24,
    search: '  Jevon  ',
    conference: ' WCC ',
    position: 'Forward',
    eligibleOnly: false,
    signal: controller.signal,
  });
  await modules.getNcaaPlayerDetail(4756, 2027, controller.signal);

  assert.deepEqual(requests[0]?.params, {
    season: 2027,
    limit: 24,
    offset: 24,
    search: 'Jevon',
    eligible_only: false,
    conference: 'WCC',
    position: 'Forward',
  });
  assert.equal(requests[0]?.signal, controller.signal);
  assert.equal(requests[1]?.url, '/ncaa/players/4756');
  assert.deepEqual(requests[1]?.params, { season: 2027 });
});

test('roster-only and missing values remain unavailable rather than zero', () => {
  const rosterOnly = createDiscovery({
    display_name: 'Roster Only',
    impact_score: null,
    rank: null,
    eligible: false,
    position_group: 'Unknown',
    games: null,
    minutes: null,
    confidence: null,
    hidden_gem: null,
    has_statistics: false,
  });
  const explorerHtml = renderExplorer({
    data: createDiscoveryResponse([rosterOnly]),
  });
  const profileHtml = renderProfile({
    bundle: createBundle(
      createDetail({
        display_name: 'Roster Only',
        position_group: 'Unknown',
        has_statistics: false,
        statistics: null,
        eligible: false,
        eligibility_reasons: ['no_season_statistics'],
        rank: null,
        impact_score: null,
        confidence: null,
        components: [],
        hidden_gem: null,
      }),
    ),
  });

  assert.match(explorerHtml, /Roster only/);
  assert.match(explorerHtml, /Position unavailable/);
  assert.match(profileHtml, /Roster-only player/);
  assert.match(profileHtml, /Missing statistics are not treated as zero/);
  assert.match(profileHtml, /No eligible Impact Score/);
  assert.doesNotMatch(profileHtml, />0\.0</);
});

test('profile renders season totals, all seven components, confidence, and AP limitations', () => {
  const html = renderProfile();

  assert.match(html, /Compare this player/);
  assert.match(html, /href="\/compare\?player=4756%3A2027"/);
  assert.match(html, /Season totals/);
  assert.match(html, />92</);
  assert.match(html, /Observed true shooting/);
  assert.match(html, /60\.2%/);
  assert.equal((html.match(/Score contribution/g) ?? []).length, 1);
  for (const [, label] of componentDefinitions) {
    assert.match(html, new RegExp(label));
  }
  assert.match(html, /limited/i);
  assert.match(html, /team-level exposure/i);
  assert.match(html, /does not measure individual scouting attention/);
});

test('historical affiliations preserve athlete identity without inferring a transfer', () => {
  const html = renderProfile();

  assert.match(html, /Available season affiliations/);
  assert.match(html, /New Mexico/);
  assert.match(html, /Loyola Marymount/);
  assert.match(html, /not labeled a transfer/);
  assert.match(html, /href="\/players\/4756\?season=2026"/);
  assert.match(html, /Incomplete 2027 totals should not/);
});

test('zero attempts preserve unavailable observed true shooting', () => {
  const detail = createDetail({
    statistics: {
      ...createDetail().statistics!,
      points: 0,
      field_goals_attempted: 0,
      free_throws_attempted: 0,
      observed_true_shooting: null,
    },
    components: createComponents().map((component) =>
      component.key === 'scoring_efficiency'
        ? { ...component, observed: null }
        : component,
    ),
  });
  const html = renderProfile({ bundle: createBundle(detail) });

  assert.match(html, /Observed true shooting/);
  assert.match(html, /Unavailable when no shooting possessions/);
  assert.match(html, /Stabilized true shooting/);
  assert.match(
    html,
    /Stabilized true shooting[\s\S]{0,500}<td[^>]*>Unavailable<\/td>/,
  );
});

test('player explorer and profile render loading, error, and empty states', () => {
  const loading = renderExplorer({ data: null, isLoading: true });
  const error = renderProfile({ bundle: null, error: 'Player not found.' });
  const empty = renderExplorer({ data: createDiscoveryResponse([]) });

  assert.match(loading, /Loading NCAA players/);
  assert.match(error, /Unable to load data/);
  assert.match(error, /Retry profile/);
  assert.match(empty, /No players found/);
});
