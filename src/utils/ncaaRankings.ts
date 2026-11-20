import type {
  NcaaPositionGroup,
  NcaaRankingPlayer,
  NcaaSeason,
} from '../types/ncaa';

export const NCAA_RANKINGS_PAGE_SIZE = 25;

export interface NcaaRankingControlsState {
  season: NcaaSeason;
  hiddenGemsOnly: boolean;
  conference: string;
  position: NcaaPositionGroup | undefined;
  offset: number;
}

export type NcaaRankingControlsAction =
  | { type: 'seasonChanged'; season: NcaaSeason }
  | { type: 'hiddenGemsChanged'; hiddenGemsOnly: boolean }
  | { type: 'conferenceChanged'; conference: string }
  | { type: 'positionChanged'; position: NcaaPositionGroup | undefined }
  | { type: 'pageChanged'; offset: number }
  | { type: 'filtersCleared' };

export const initialNcaaRankingControls: NcaaRankingControlsState = {
  season: 2027,
  hiddenGemsOnly: false,
  conference: '',
  position: undefined,
  offset: 0,
};

export function ncaaRankingControlsReducer(
  state: NcaaRankingControlsState,
  action: NcaaRankingControlsAction,
): NcaaRankingControlsState {
  switch (action.type) {
    case 'seasonChanged':
      return { ...state, season: action.season, conference: '', offset: 0 };
    case 'hiddenGemsChanged':
      return { ...state, hiddenGemsOnly: action.hiddenGemsOnly, offset: 0 };
    case 'conferenceChanged':
      return { ...state, conference: action.conference.trim(), offset: 0 };
    case 'positionChanged':
      return { ...state, position: action.position, offset: 0 };
    case 'pageChanged':
      return { ...state, offset: Math.max(0, action.offset) };
    case 'filtersCleared':
      return {
        ...state,
        hiddenGemsOnly: false,
        conference: '',
        position: undefined,
        offset: 0,
      };
  }
}

export function getRankingTeamLabel(player: NcaaRankingPlayer): string {
  if (player.affiliations.length === 0) return 'Team unavailable';
  return player.affiliations.map(({ team_name }) => team_name).join(' / ');
}

export function getRankingConferenceLabel(player: NcaaRankingPlayer): string {
  const conferences = Array.from(
    new Set(
      player.affiliations
        .map(({ conference }) => conference)
        .filter((conference): conference is string => Boolean(conference)),
    ),
  );
  return conferences.length > 0 ? conferences.join(' / ') : 'Conference unavailable';
}

export function getRankingPositionLabel(player: NcaaRankingPlayer): string {
  return player.position_group === 'Unknown'
    ? 'Position unavailable'
    : player.position_group;
}

export function formatImpactScore(score: number | null): string {
  return score === null || !Number.isFinite(score) ? '—' : score.toFixed(1);
}

export function getPreviousRankingOffset(offset: number): number {
  return Math.max(0, offset - NCAA_RANKINGS_PAGE_SIZE);
}

export function getNextRankingOffset(offset: number): number {
  return offset + NCAA_RANKINGS_PAGE_SIZE;
}

export function getNcaaRankingControlsFromSearchParams(
  searchParams: URLSearchParams,
): NcaaRankingControlsState {
  return {
    season: searchParams.get('season') === '2026' ? 2026 : 2027,
    hiddenGemsOnly: searchParams.get('hidden_gems') === 'true',
    conference: (searchParams.get('conference') ?? '').trim().slice(0, 30),
    position: parsePosition(searchParams.get('position')),
    offset: parseOffset(searchParams.get('offset'), NCAA_RANKINGS_PAGE_SIZE),
  };
}

export function getNcaaRankingSearchParams(
  controls: NcaaRankingControlsState,
): URLSearchParams {
  const params = new URLSearchParams({ season: String(controls.season) });
  if (controls.hiddenGemsOnly) params.set('hidden_gems', 'true');
  if (controls.conference) params.set('conference', controls.conference);
  if (controls.position) params.set('position', controls.position);
  if (controls.offset > 0) params.set('offset', String(controls.offset));
  return params;
}

function parsePosition(value: string | null): NcaaPositionGroup | undefined {
  return value === 'Guard' ||
    value === 'Forward' ||
    value === 'Center' ||
    value === 'Unknown'
    ? value
    : undefined;
}

function parseOffset(value: string | null, pageSize: number): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0
    ? Math.floor(parsed / pageSize) * pageSize
    : 0;
}
