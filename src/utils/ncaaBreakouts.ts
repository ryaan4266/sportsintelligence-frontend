import type {
  NcaaBreakoutConfidenceLevel,
  NcaaBreakoutEligibilityClass,
  NcaaBreakoutPlayer,
  NcaaBreakoutTier,
  NcaaSeason,
} from '../types/ncaa';

export const NCAA_BREAKOUT_PAGE_SIZE = 25;

export interface NcaaBreakoutControlsState {
  season: NcaaSeason;
  teamId: number | undefined;
  eligibilityClass: 'all' | 'priority' | 'provisional';
  confidence: NcaaBreakoutConfidenceLevel | undefined;
  offset: number;
}

export type NcaaBreakoutControlsAction =
  | { type: 'seasonChanged'; season: NcaaSeason }
  | { type: 'teamChanged'; teamId: number | undefined }
  | {
      type: 'eligibilityChanged';
      eligibilityClass: NcaaBreakoutControlsState['eligibilityClass'];
    }
  | {
      type: 'confidenceChanged';
      confidence: NcaaBreakoutConfidenceLevel | undefined;
    }
  | { type: 'pageChanged'; offset: number }
  | { type: 'filtersCleared' };

export function ncaaBreakoutControlsReducer(
  state: NcaaBreakoutControlsState,
  action: NcaaBreakoutControlsAction,
): NcaaBreakoutControlsState {
  switch (action.type) {
    case 'seasonChanged':
      return { ...state, season: action.season, teamId: undefined, offset: 0 };
    case 'teamChanged':
      return { ...state, teamId: action.teamId, offset: 0 };
    case 'eligibilityChanged':
      return { ...state, eligibilityClass: action.eligibilityClass, offset: 0 };
    case 'confidenceChanged':
      return { ...state, confidence: action.confidence, offset: 0 };
    case 'pageChanged':
      return { ...state, offset: Math.max(0, action.offset) };
    case 'filtersCleared':
      return {
        ...state,
        teamId: undefined,
        eligibilityClass: 'all',
        confidence: undefined,
        offset: 0,
      };
  }
}

export function getNcaaBreakoutControlsFromSearchParams(
  searchParams: URLSearchParams,
): NcaaBreakoutControlsState {
  return {
    season: searchParams.get('season') === '2026' ? 2026 : 2027,
    teamId: parsePositiveInteger(searchParams.get('team_id')),
    eligibilityClass: parseEligibility(searchParams.get('eligibility_class')),
    confidence: parseConfidence(searchParams.get('confidence')),
    offset: parseOffset(searchParams.get('offset')),
  };
}

export function getNcaaBreakoutSearchParams(
  controls: NcaaBreakoutControlsState,
): URLSearchParams {
  const params = new URLSearchParams({ season: String(controls.season) });
  if (controls.teamId !== undefined) params.set('team_id', String(controls.teamId));
  if (controls.eligibilityClass !== 'all') {
    params.set('eligibility_class', controls.eligibilityClass);
  }
  if (controls.confidence) params.set('confidence', controls.confidence);
  if (controls.offset > 0) params.set('offset', String(controls.offset));
  return params;
}

export function formatBreakoutScore(value: number | null): string {
  return value === null || !Number.isFinite(value) ? '—' : value.toFixed(1);
}

export function formatBreakoutComponent(value: number | null): string {
  return value === null || !Number.isFinite(value) ? 'Unavailable' : value.toFixed(3);
}

export function getBreakoutTeamLabel(player: NcaaBreakoutPlayer): string {
  if (player.recent_teams.length > 0) {
    return player.recent_teams.map(({ team_name }) => team_name).join(' / ');
  }
  const teamIds = player.recent_sample?.team_ids ?? [];
  return teamIds.length > 0
    ? teamIds.map((teamId) => `Team ${teamId}`).join(' / ')
    : 'Recent team unavailable';
}

export function getBreakoutEligibilityLabel(
  value: NcaaBreakoutEligibilityClass,
): string {
  switch (value) {
    case 'priority':
      return 'Priority review';
    case 'standard':
      return 'Standard sample';
    case 'provisional':
      return 'Provisional sample';
    case 'insufficient':
      return 'Insufficient evidence';
  }
}

export function getBreakoutTierLabel(value: NcaaBreakoutTier | null): string {
  switch (value) {
    case 'PRIORITY_REVIEW':
      return 'Priority review';
    case 'WATCH':
      return 'Watch';
    case 'MONITOR':
      return 'Monitor';
    default:
      return 'Not classified';
  }
}

export function getBreakoutConfidenceLabel(
  value: NcaaBreakoutConfidenceLevel | undefined,
): string {
  return value ? `${value[0].toUpperCase()}${value.slice(1)}` : 'Unavailable';
}

export function getBreakoutReasonLabel(value: string | null): string | null {
  if (!value) return null;
  const labels: Record<string, string> = {
    SCORING_RATE_INCREASED: 'Recent scoring rate improved relative to baseline.',
    PLAYMAKING_INCREASED: 'Recent assist rate improved relative to baseline.',
    REBOUNDING_INCREASED: 'Recent rebounding rate improved relative to baseline.',
    STEAL_RATE_INCREASED: 'Recent steal rate improved relative to baseline.',
    BLOCK_RATE_INCREASED: 'Recent block rate improved relative to baseline.',
    TURNOVER_RATE_DECREASED: 'Recent turnover rate improved relative to baseline.',
    SCORING_EFFICIENCY_INCREASED:
      'Recent scoring efficiency improved relative to baseline.',
  };
  return labels[value] ?? value;
}

function parsePositiveInteger(value: string | null): number | undefined {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
}

function parseEligibility(
  value: string | null,
): NcaaBreakoutControlsState['eligibilityClass'] {
  return value === 'priority' || value === 'provisional' ? value : 'all';
}

function parseConfidence(
  value: string | null,
): NcaaBreakoutConfidenceLevel | undefined {
  return value === 'low' || value === 'medium' || value === 'high'
    ? value
    : undefined;
}

function parseOffset(value: string | null): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0
    ? Math.floor(parsed / NCAA_BREAKOUT_PAGE_SIZE) * NCAA_BREAKOUT_PAGE_SIZE
    : 0;
}
