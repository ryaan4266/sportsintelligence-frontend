import type {
  ApProgramStatus,
  NcaaImpactComponent,
  NcaaPlayerDetail,
  NcaaPlayerDiscovery,
  NcaaPositionGroup,
  NcaaSeason,
} from '../types/ncaa';
import { formatDecimal, formatPercentage } from './formatters';

export const NCAA_PLAYER_PAGE_SIZE = 24;
export const NCAA_PLAYER_SEARCH_DEBOUNCE_MS = 300;

export interface NcaaPlayerControlsState {
  season: NcaaSeason;
  search: string;
  conference: string;
  position: NcaaPositionGroup | undefined;
  offset: number;
}

export type NcaaPlayerControlsAction =
  | { type: 'seasonChanged'; season: NcaaSeason }
  | { type: 'searchChanged'; search: string }
  | { type: 'conferenceChanged'; conference: string }
  | { type: 'positionChanged'; position: NcaaPositionGroup | undefined }
  | { type: 'pageChanged'; offset: number }
  | { type: 'filtersCleared' };

export const initialNcaaPlayerControls: NcaaPlayerControlsState = {
  season: 2027,
  search: '',
  conference: '',
  position: undefined,
  offset: 0,
};

export function ncaaPlayerControlsReducer(
  state: NcaaPlayerControlsState,
  action: NcaaPlayerControlsAction,
): NcaaPlayerControlsState {
  switch (action.type) {
    case 'seasonChanged':
      return { ...state, season: action.season, conference: '', offset: 0 };
    case 'searchChanged':
      return { ...state, search: action.search, offset: 0 };
    case 'conferenceChanged':
      return { ...state, conference: action.conference.trim(), offset: 0 };
    case 'positionChanged':
      return { ...state, position: action.position, offset: 0 };
    case 'pageChanged':
      return { ...state, offset: Math.max(0, action.offset) };
    case 'filtersCleared':
      return {
        ...state,
        search: '',
        conference: '',
        position: undefined,
        offset: 0,
      };
  }
}

export function getNcaaPlayerProfilePath(
  athleteId: number,
  season: NcaaSeason,
  returnTo?: string,
): string {
  const params = new URLSearchParams({ season: String(season) });
  if (returnTo) params.set('from', returnTo);
  return `/players/${athleteId}?${params.toString()}`;
}

export function parseNcaaSeason(value: string | null): NcaaSeason | null {
  return value === '2026' || value === '2027' ? Number(value) as NcaaSeason : null;
}

export function getNcaaPlayerControlsFromSearchParams(
  searchParams: URLSearchParams,
): NcaaPlayerControlsState {
  return {
    season: searchParams.get('season') === '2026' ? 2026 : 2027,
    search: (searchParams.get('search') ?? '').slice(0, 100),
    conference: (searchParams.get('conference') ?? '').trim().slice(0, 30),
    position: parsePosition(searchParams.get('position')),
    offset: parseOffset(searchParams.get('offset')),
  };
}

export function getNcaaPlayerSearchParams(
  controls: NcaaPlayerControlsState,
): URLSearchParams {
  const params = new URLSearchParams({ season: String(controls.season) });
  if (controls.search) params.set('search', controls.search);
  if (controls.conference) params.set('conference', controls.conference);
  if (controls.position) params.set('position', controls.position);
  if (controls.offset > 0) params.set('offset', String(controls.offset));
  return params;
}

export function getSafeDiscoveryReturnPath(value: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value, 'https://athena.local');
    if (
      url.origin === 'https://athena.local' &&
      (url.pathname === '/rankings' ||
        url.pathname === '/players' ||
        url.pathname === '/breakouts')
    ) {
      return `${url.pathname}${url.search}`;
    }
  } catch {
    return null;
  }
  return null;
}

export function getPlayerTeamNames(
  player: Pick<NcaaPlayerDiscovery | NcaaPlayerDetail, 'affiliations'>,
): string {
  return player.affiliations.length > 0
    ? player.affiliations.map((affiliation) => affiliation.team_name).join(' / ')
    : 'Team unavailable';
}

export function getPlayerConferenceNames(
  player: Pick<NcaaPlayerDiscovery | NcaaPlayerDetail, 'affiliations'>,
): string {
  const conferences = Array.from(
    new Set(
      player.affiliations
        .map((affiliation) => affiliation.conference)
        .filter((conference): conference is string => Boolean(conference)),
    ),
  );
  return conferences.length > 0 ? conferences.join(' / ') : 'Conference unavailable';
}

export function getPlayerPositionLabel(
  player: Pick<NcaaPlayerDiscovery | NcaaPlayerDetail, 'position_group'>,
): string {
  return player.position_group === 'Unknown'
    ? 'Position unavailable'
    : player.position_group;
}

export function formatAvailableNumber(
  value: number | null | undefined,
  maximumFractionDigits = 1,
): string {
  return typeof value === 'number' && Number.isFinite(value)
    ? formatDecimal(value, maximumFractionDigits)
    : 'Unavailable';
}

export function formatAvailablePercentage(
  value: number | null | undefined,
): string {
  return typeof value === 'number' && Number.isFinite(value)
    ? formatPercentage(value)
    : 'Unavailable';
}

export function formatComponentObserved(component: NcaaImpactComponent): string {
  if (component.observed === null) return 'Unavailable';
  return component.key === 'scoring_efficiency'
    ? formatPercentage(component.observed)
    : `${formatDecimal(component.observed, 1)} per 40`;
}

export function formatComponentStabilized(component: NcaaImpactComponent): string {
  if (component.stabilized === null) return 'Unavailable';
  return component.key === 'scoring_efficiency'
    ? formatPercentage(component.stabilized)
    : `${formatDecimal(component.stabilized, 1)} per 40`;
}

export function getApProgramLabel(status: ApProgramStatus): string {
  switch (status) {
    case 'top_25_program':
      return 'Top-25 program evidence available';
    case 'ap_entry_without_top_25':
      return 'AP entry without a Top-25 rank';
    case 'no_ap_entry':
      return 'No AP entry in available snapshots';
  }
}

function parsePosition(value: string | null): NcaaPositionGroup | undefined {
  return value === 'Guard' ||
    value === 'Forward' ||
    value === 'Center' ||
    value === 'Unknown'
    ? value
    : undefined;
}

function parseOffset(value: string | null): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0
    ? Math.floor(parsed / NCAA_PLAYER_PAGE_SIZE) * NCAA_PLAYER_PAGE_SIZE
    : 0;
}
