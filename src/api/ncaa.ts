import axios from 'axios';
import apiClient from './client';
import type {
  NcaaBreakoutConfidenceLevel,
  NcaaBreakoutLeaderboardResponse,
  NcaaBreakoutPlayerDetail,
  NcaaMethodologyResponse,
  NcaaPlayerComparisonResponse,
  NcaaPlayerComparisonSelection,
  NcaaPlayerDetail,
  NcaaPlayerDiscoveryResponse,
  NcaaPlayerProfileBundle,
  NcaaPositionGroup,
  NcaaRankingsResponse,
  NcaaSeason,
} from '../types/ncaa';

export interface GetNcaaBreakoutsOptions {
  season: NcaaSeason;
  limit?: number;
  offset?: number;
  teamId?: number;
  eligibilityClass?: 'all' | 'priority' | 'provisional';
  confidence?: NcaaBreakoutConfidenceLevel;
  signal?: AbortSignal;
}

export async function getNcaaBreakouts(
  options: GetNcaaBreakoutsOptions,
): Promise<NcaaBreakoutLeaderboardResponse> {
  const response = await apiClient.get<NcaaBreakoutLeaderboardResponse>(
    '/ncaa/breakouts',
    {
      signal: options.signal,
      params: {
        season: options.season,
        ...(options.limit !== undefined ? { limit: options.limit } : {}),
        ...(options.offset !== undefined ? { offset: options.offset } : {}),
        ...(options.teamId !== undefined ? { team_id: options.teamId } : {}),
        ...(options.eligibilityClass
          ? { eligibility_class: options.eligibilityClass }
          : {}),
        ...(options.confidence ? { confidence: options.confidence } : {}),
      },
    },
  );
  return response.data;
}

export async function getNcaaPlayerBreakout(
  athleteId: number,
  season: NcaaSeason,
  signal?: AbortSignal,
): Promise<NcaaBreakoutPlayerDetail> {
  const response = await apiClient.get<NcaaBreakoutPlayerDetail>(
    `/ncaa/players/${athleteId}/breakout`,
    { signal, params: { season } },
  );
  return response.data;
}

export interface GetNcaaRankingsOptions {
  season: NcaaSeason;
  limit?: number;
  offset?: number;
  eligibleOnly?: boolean;
  hiddenGemsOnly?: boolean;
  conference?: string;
  position?: NcaaPositionGroup;
  signal?: AbortSignal;
}

export async function getNcaaRankings(
  options: GetNcaaRankingsOptions,
): Promise<NcaaRankingsResponse> {
  const conference = options.conference?.trim();
  const response = await apiClient.get<NcaaRankingsResponse>('/ncaa/rankings', {
    signal: options.signal,
    params: {
      season: options.season,
      ...(options.limit !== undefined ? { limit: options.limit } : {}),
      ...(options.offset !== undefined ? { offset: options.offset } : {}),
      ...(options.eligibleOnly !== undefined
        ? { eligible_only: options.eligibleOnly }
        : {}),
      ...(options.hiddenGemsOnly !== undefined
        ? { hidden_gems_only: options.hiddenGemsOnly }
        : {}),
      ...(conference ? { conference } : {}),
      ...(options.position ? { position: options.position } : {}),
    },
  });
  return response.data;
}

export interface GetNcaaPlayersOptions {
  season: NcaaSeason;
  limit?: number;
  offset?: number;
  search?: string;
  eligibleOnly?: boolean;
  hiddenGemsOnly?: boolean;
  conference?: string;
  position?: NcaaPositionGroup;
  signal?: AbortSignal;
}

export async function getNcaaPlayers(
  options: GetNcaaPlayersOptions,
): Promise<NcaaPlayerDiscoveryResponse> {
  const search = options.search?.trim();
  const conference = options.conference?.trim();
  const response = await apiClient.get<NcaaPlayerDiscoveryResponse>(
    '/ncaa/players',
    {
      signal: options.signal,
      params: {
        season: options.season,
        ...(options.limit !== undefined ? { limit: options.limit } : {}),
        ...(options.offset !== undefined ? { offset: options.offset } : {}),
        ...(search ? { search } : {}),
        ...(options.eligibleOnly !== undefined
          ? { eligible_only: options.eligibleOnly }
          : {}),
        ...(options.hiddenGemsOnly !== undefined
          ? { hidden_gems_only: options.hiddenGemsOnly }
          : {}),
        ...(conference ? { conference } : {}),
        ...(options.position ? { position: options.position } : {}),
      },
    },
  );
  return response.data;
}

export async function getNcaaPlayerDetail(
  athleteId: number,
  season: NcaaSeason,
  signal?: AbortSignal,
): Promise<NcaaPlayerDetail> {
  const response = await apiClient.get<NcaaPlayerDetail>(
    `/ncaa/players/${athleteId}`,
    { signal, params: { season } },
  );
  return response.data;
}

export async function compareNcaaPlayers(
  selections: NcaaPlayerComparisonSelection[],
  signal?: AbortSignal,
): Promise<NcaaPlayerComparisonResponse> {
  const uniqueSelections = new Set(
    selections.map(({ athlete_id, season }) => `${athlete_id}:${season}`),
  );
  if (
    selections.length < 2 ||
    selections.length > 3 ||
    uniqueSelections.size !== selections.length
  ) {
    throw new Error('NCAA comparisons require 2–3 unique athlete-season selections.');
  }

  const response = await apiClient.post<NcaaPlayerComparisonResponse>(
    '/ncaa/player-comparisons',
    { selections },
    { signal },
  );
  return response.data;
}

export async function getNcaaPlayerProfileBundle(
  athleteId: number,
  selectedSeason: NcaaSeason,
  signal?: AbortSignal,
): Promise<NcaaPlayerProfileBundle> {
  const alternateSeason: NcaaSeason = selectedSeason === 2027 ? 2026 : 2027;
  const [selectedResult, alternateResult] = await Promise.allSettled([
    getNcaaPlayerDetail(athleteId, selectedSeason, signal),
    getNcaaPlayerDetail(athleteId, alternateSeason, signal),
  ]);

  if (selectedResult.status === 'rejected') {
    throw selectedResult.reason;
  }

  const seasons = [
    selectedResult.value,
    ...(alternateResult.status === 'fulfilled' ? [alternateResult.value] : []),
  ].sort((left, right) => right.season - left.season);

  return {
    selected: selectedResult.value,
    seasons,
    historyStatus:
      alternateResult.status === 'fulfilled'
        ? 'available'
        : axios.isAxiosError(alternateResult.reason) &&
            alternateResult.reason.response?.status === 404
          ? 'not_found'
          : 'error',
  };
}

export async function getNcaaMethodology(
  signal?: AbortSignal,
): Promise<NcaaMethodologyResponse> {
  const response = await apiClient.get<NcaaMethodologyResponse>(
    '/ncaa/methodology',
    { signal },
  );
  return response.data;
}
