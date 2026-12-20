import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { createServer, type ViteDevServer } from 'vite';
import type {
  NcaaBreakoutLeaderboardResponse,
  NcaaBreakoutPlayer,
  NcaaBreakoutPlayerDetail,
} from '../src/types/ncaa.ts';

let server: ViteDevServer;
let modules: Record<string, any>;

before(async () => {
  server = await createServer({
    appType: 'custom',
    logLevel: 'silent',
    server: { hmr: false, middlewareMode: true },
  });
  const [page, evidence, utilities, api, client, auth, watchlist] = await Promise.all([
    server.ssrLoadModule('/src/pages/Breakouts.tsx'),
    server.ssrLoadModule('/src/components/analytics/NcaaBreakoutEvidence.tsx'),
    server.ssrLoadModule('/src/utils/ncaaBreakouts.ts'),
    server.ssrLoadModule('/src/api/ncaa.ts'),
    server.ssrLoadModule('/src/api/client.ts'),
    server.ssrLoadModule('/src/contexts/AuthContext.tsx'),
    server.ssrLoadModule('/src/contexts/WatchlistContext.tsx'),
  ]);
  modules = { ...page, ...evidence, ...utilities, ...api, ...client, ...auth, ...watchlist };
});

after(async () => {
  await server.close();
});

function player(overrides: Partial<NcaaBreakoutPlayer> = {}): NcaaBreakoutPlayer {
  return {
    athlete_id: 42,
    display_name: 'Real Prospect',
    season: 2027,
    eligibility_status: 'ELIGIBLE',
    eligibility_class: 'priority',
    score_status: 'SCORED',
    score: 94.2,
    rank: 3,
    tier: 'PRIORITY_REVIEW',
    provisional: false,
    standard_sample: true,
    priority_eligible: true,
    confidence: { value: 0.56, level: 'high', provisional: false },
    improvement: 0.41,
    current_quality: 0.33,
    opportunity: 0.08,
    recent_teams: [{ team_id: 7, team_name: 'Example State' }],
    recent_sample: {
      games: 5,
      minutes: 150,
      first_game_at: '2026-11-01T00:00:00Z',
      last_game_at: '2026-11-10T00:00:00Z',
      team_ids: [7],
    },
    baseline_sample: {
      games: 5,
      minutes: 130,
      first_game_at: '2026-10-01T00:00:00Z',
      last_game_at: '2026-10-20T00:00:00Z',
      team_ids: [7],
    },
    primary_reason: 'SCORING_RATE_INCREASED',
    warnings: [],
    ...overrides,
  };
}

function response(items = [player()]): NcaaBreakoutLeaderboardResponse {
  return {
    metadata: {
      methodology_version: 'athena-breakout-v0.1.0',
      coverage_policy_version: 'phase-5d-contract-2026-12-10',
      season: 2027,
      evaluation_cutoff: '2026-12-09T23:59:59Z',
      latest_source_game_at: '2026-12-03T23:00:00Z',
      cutoff_policy: 'latest_completed_utc_day_only',
      cutoff_semantics: 'completed UTC day',
      pipeline_status: 'COMPLETE',
      snapshot_status: 'COMPLETE',
      snapshot_id: 'snapshot',
      input_fingerprint: 'fingerprint',
      source_games: 100,
      source_player_rows: 2000,
      qualifying_population_rows: 1800,
      cohort: {
        candidate_athletes: 100,
        eligible_athletes: 80,
        insufficient_athletes: 20,
        excluded_data_quality_athletes: 0,
        provisional_athletes: 10,
        priority_eligible_athletes: 40,
        scored_athletes: 80,
        null_score_athletes: 20,
        low_confidence_athletes: 10,
        medium_confidence_athletes: 30,
        high_confidence_athletes: 40,
        invalid_player_observations: 0,
        coverage_excluded_player_observations: 0,
        minimum_score: 0,
        maximum_score: 100,
      },
      game_exclusion_counts: {},
      known_quarantined_games: 0,
      known_partial_games: 0,
      recovered_games: 0,
      percentile_population: 'season cohort',
      tie_breaking: 'athlete id',
      rounding: 'display only',
      score_interpretation: 'cohort-relative and not a probability',
      research_status: 'exploratory',
      filtering_policy: 'score before filtering',
      team_filter_semantics: 'recent team only',
      provenance_limitation: 'historical reconstruction is limited',
      team_options: [{ team_id: 7, team_name: 'Example State' }],
    },
    items,
    pagination: { total: items.length, limit: 25, offset: 0, has_more: false },
  };
}

function wrap(element: React.ReactElement): React.ReactElement {
  return React.createElement(
    MemoryRouter,
    { initialEntries: ['/breakouts?season=2027'] },
    React.createElement(
      modules.AuthProvider,
      null,
      React.createElement(modules.WatchlistProvider, null, element),
    ),
  );
}

function renderDiscovery(data: NcaaBreakoutLeaderboardResponse, teamId?: number): string {
  return renderToStaticMarkup(
    wrap(
      React.createElement(modules.BreakoutsView, {
        data,
        error: null,
        isLoading: false,
        controls: {
          season: 2027,
          teamId,
          eligibilityClass: 'all',
          confidence: undefined,
          offset: 0,
        },
        onSeasonChange() {},
        onTeamChange() {},
        onEligibilityChange() {},
        onConfidenceChange() {},
        onPageChange() {},
        onClearFilters() {},
        onRetry() {},
      }),
    ),
  );
}

function demoResponse(items = [player()]): NcaaBreakoutLeaderboardResponse {
  const data = response(items);
  data.metadata.is_demo_snapshot = true;
  data.metadata.evaluation_cutoff = '2026-12-13T23:59:59.999999Z';
  return data;
}

test('discovery renders authoritative score, team, filters, explanation, and cutoff', () => {
  const html = renderDiscovery(response());
  assert.match(html, /Real Prospect/);
  assert.match(html, /Example State/);
  assert.match(html, /94\.2/);
  assert.match(html, /Breakout rank #3/);
  assert.match(html, /not a probability/i);
  assert.match(html, /Latest stored game/);
  assert.match(html, /Evaluation cutoff/);
  assert.doesNotMatch(html, /Historical demo snapshot/);
  assert.match(html, /scoring rate improved/i);
  assert.doesNotMatch(html, /SCORING_RATE_INCREASED/);
  assert.match(html, /Save player/);
  assert.match(html, /aria-label="Save Real Prospect to watchlist"/);
});

test('discovery reports unavailable source freshness without implying live coverage', () => {
  const data = response();
  data.metadata.latest_source_game_at = null;
  const html = renderDiscovery(data);
  assert.match(html, /Latest stored game\s*unavailable/);
  assert.match(html, /Evaluation cutoff/);
});

test('demo discovery preserves UTC dates and distinguishes an empty cohort from empty filters', () => {
  const populated = renderDiscovery(demoResponse());
  const filtered = renderDiscovery(demoResponse([]), 7);
  const noScoredCandidates = demoResponse([]);
  noScoredCandidates.metadata.cohort.scored_athletes = 0;
  const empty = renderDiscovery(noScoredCandidates);

  for (const html of [populated, filtered, empty]) {
    assert.match(html, /Historical demo snapshot/);
    assert.match(html, /Evaluation cutoff <time dateTime="2026-12-13">Dec 13, 2026 UTC<\/time>/);
    assert.match(html, /Latest stored game <time dateTime="2026-12-03">Dec 3, 2026 UTC<\/time>/);
  }
  assert.match(populated, /Showing 1–1 of 1 scored athletes/);
  assert.match(filtered, /No breakout candidates match these filters/);
  assert.match(empty, /No scored candidates in this snapshot/);
  assert.doesNotMatch(empty, /No breakout candidates match these filters/);
});

test('URL controls validate filters, preserve supported state, and reset pagination', () => {
  const controls = modules.getNcaaBreakoutControlsFromSearchParams(
    new URLSearchParams(
      'season=2026&team_id=7&eligibility_class=priority&confidence=high&offset=50',
    ),
  );
  assert.deepEqual(controls, {
    season: 2026,
    teamId: 7,
    eligibilityClass: 'priority',
    confidence: 'high',
    offset: 50,
  });
  assert.equal(
    modules.getNcaaBreakoutSearchParams(controls).toString(),
    'season=2026&team_id=7&eligibility_class=priority&confidence=high&offset=50',
  );
  assert.equal(
    modules.ncaaBreakoutControlsReducer(controls, {
      type: 'confidenceChanged',
      confidence: 'low',
    }).offset,
    0,
  );
  assert.equal(
    modules.getNcaaBreakoutControlsFromSearchParams(
      new URLSearchParams('season=invalid&team_id=-1&confidence=nope&offset=3'),
    ).season,
    2027,
  );
});

test('breakout request uses exact supported backend filters and cancellation', async () => {
  const requests: Record<string, any>[] = [];
  const controller = new AbortController();
  modules.apiClient.defaults.adapter = async (config: Record<string, any>) => {
    requests.push(config);
    return { config, data: response(), headers: {}, status: 200, statusText: 'OK' };
  };
  await modules.getNcaaBreakouts({
    season: 2027,
    teamId: 7,
    eligibilityClass: 'provisional',
    confidence: 'medium',
    limit: 25,
    offset: 25,
    signal: controller.signal,
  });
  assert.equal(requests[0].url, '/ncaa/breakouts');
  assert.deepEqual(requests[0].params, {
    season: 2027,
    limit: 25,
    offset: 25,
    team_id: 7,
    eligibility_class: 'provisional',
    confidence: 'medium',
  });
  assert.equal(requests[0].signal, controller.signal);
});

test('player evidence preserves null scores and renders aggregate and robustness evidence', () => {
  const base = player({ score: null, rank: null, score_status: 'INSUFFICIENT_EVIDENCE' });
  const window = {
    ...base.recent_sample!,
    points: 80,
    rebounds: 30,
    assists: 22,
    steals: 8,
    blocks: 4,
    turnovers: 10,
    field_goals_made: 28,
    field_goals_attempted: 60,
    three_point_made: 10,
    three_point_attempted: 25,
    free_throws_made: 14,
    free_throws_attempted: 18,
    shot_opportunities: 70,
    points_per_40: 21.3,
    assists_per_40: 5.9,
    rebounds_per_40: 8,
    steals_per_40: 2.1,
    blocks_per_40: 1.1,
    turnovers_per_40: 2.7,
    true_shooting: 0.61,
    true_shooting_used_prior: false,
  };
  const detail: NcaaBreakoutPlayerDetail = {
    ...base,
    metadata: demoResponse().metadata,
    eligibility_reasons: ['minimum baseline not met'],
    exclusion_counts: {},
    raw_opportunity: 0.1,
    opportunity_gate: 0,
    latent_evidence: 0.2,
    recent_statistics: window,
    baseline_statistics: { ...window, points: 55, true_shooting: 0.52 },
    metrics: [
      {
        code: 'scoring',
        label: 'Scoring rate',
        direction: 'higher',
        unit: 'per_40',
        weight: 0.3,
        baseline_value: 15,
        recent_value: 21.3,
        directional_delta: 6.3,
        paired_reliability: 0.7,
        improvement_value: 4.4,
        improvement_percentile: 0.9,
        improvement_contribution: 0.27,
        stabilized_recent: 19,
        quality_percentile: 0.8,
        quality_contribution: 0.24,
      },
    ],
    persistence: {
      iterations: 5,
      positive_count: 5,
      minimum_improvement: 0.12,
      maximum_drop: 0.03,
      outlier_sensitive: false,
      values: [{ omitted_game_id: 100, improvement: 0.12 }],
    },
    efficiency_guard_failed: false,
    explanations: [
      {
        code: 'scoring',
        importance: 'primary',
        metric: 'scoring',
        baseline: 15,
        recent: 21.3,
        delta: 6.3,
        unit: 'per_40',
        contribution: 0.27,
        message: 'Scoring improved across the recent window.',
      },
    ],
    data_quality_limitations: ['Sample remains provisional.'],
  };
  const html = renderToStaticMarkup(
    React.createElement(modules.NcaaBreakoutEvidence, {
      breakout: detail,
      isLoading: false,
      error: null,
      onRetry() {},
    }),
  );
  assert.match(html, /This is not a zero score/);
  assert.match(html, /Recent window/);
  assert.match(html, /True shooting/);
  assert.match(html, /Leave-one-out robustness/);
  assert.match(html, /Scoring improved across/);
  assert.match(html, /Sample remains provisional/);
  assert.match(html, /Historical demo snapshot/);
  assert.match(html, /Evaluation cutoff <time [^>]+>Dec 13, 2026 UTC<\/time>/);
  assert.match(html, /Latest stored game <time [^>]+>Dec 3, 2026 UTC<\/time>/);
  assert.match(html, /latest stored game marks available source coverage/i);
  assert.doesNotMatch(html, /SCORING_RATE_INCREASED/);
});
