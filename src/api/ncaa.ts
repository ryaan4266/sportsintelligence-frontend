import apiClient from './client';
import type {
  NcaaPositionGroup,
  NcaaRankingsResponse,
  NcaaSeason,
} from '../types/ncaa';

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
