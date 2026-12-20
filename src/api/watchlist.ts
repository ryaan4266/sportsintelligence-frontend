import apiClient from './client';
import type { NcaaSeason } from '../types/ncaa';
import type {
  NcaaWatchlistResponse,
  NcaaWatchlistStatus,
} from '../types/watchlist';

export interface GetNcaaWatchlistOptions {
  season: NcaaSeason;
  limit?: number;
  offset?: number;
  signal?: AbortSignal;
}

export async function getNcaaWatchlist(
  options: GetNcaaWatchlistOptions,
): Promise<NcaaWatchlistResponse> {
  const response = await apiClient.get<NcaaWatchlistResponse>('/ncaa/watchlist', {
    signal: options.signal,
    params: {
      season: options.season,
      ...(options.limit !== undefined ? { limit: options.limit } : {}),
      ...(options.offset !== undefined ? { offset: options.offset } : {}),
    },
  });
  return response.data;
}

export async function saveNcaaWatchlistPlayer(
  athleteId: number,
  signal?: AbortSignal,
): Promise<NcaaWatchlistStatus> {
  const response = await apiClient.put<NcaaWatchlistStatus>(
    `/ncaa/watchlist/${athleteId}`,
    undefined,
    { signal },
  );
  return response.data;
}

export async function removeNcaaWatchlistPlayer(
  athleteId: number,
  signal?: AbortSignal,
): Promise<void> {
  await apiClient.delete(`/ncaa/watchlist/${athleteId}`, { signal });
}

export async function getNcaaWatchlistStatus(
  athleteId: number,
  signal?: AbortSignal,
): Promise<NcaaWatchlistStatus> {
  const response = await apiClient.get<NcaaWatchlistStatus>(
    `/ncaa/watchlist/${athleteId}/status`,
    { signal },
  );
  return response.data;
}
