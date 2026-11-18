import apiClient from './client';
import type {
  Game,
  GameAnalytics,
  GameDetail,
  GameCentreResponse,
  ProviderGameDetail,
  Player,
  PlayerAnalytics,
  PlayerDirectoryResponse,
  TeamAnalytics,
  TeamDetail,
  TeamSummary,
} from '../types/sports';

export interface GetPlayersOptions {
  limit?: number;
  offset?: number;
  search?: string;
  teamId?: number;
}

export async function getTeams(): Promise<TeamSummary[]> {
  const response = await apiClient.get<TeamSummary[]>('/teams');
  return response.data;
}

export async function getTeam(teamId: number): Promise<TeamDetail> {
  const response = await apiClient.get<TeamDetail>(`/teams/${teamId}`);
  return response.data;
}

export async function getPlayers(
  options: GetPlayersOptions = {},
): Promise<PlayerDirectoryResponse> {
  const trimmedSearch = options.search?.trim();
  const params = {
    ...(options.limit !== undefined ? { limit: options.limit } : {}),
    ...(options.offset !== undefined ? { offset: options.offset } : {}),
    ...(trimmedSearch ? { search: trimmedSearch } : {}),
    ...(options.teamId !== undefined ? { team_id: options.teamId } : {}),
  };
  const response = await apiClient.get<PlayerDirectoryResponse>('/players', {
    params,
  });
  return response.data;
}

export async function getPlayer(playerId: number): Promise<Player> {
  const response = await apiClient.get<Player>(`/players/${playerId}`);
  return response.data;
}

export async function getGames(): Promise<Game[]> {
  const response = await apiClient.get<Game[]>('/games');
  return response.data;
}

export interface GetGameCentreOptions {
  date: string;
  timezone?: string;
  limit?: number;
  offset?: number;
}

export async function getGameCentre(
  options: GetGameCentreOptions,
): Promise<GameCentreResponse> {
  const response = await apiClient.get<GameCentreResponse>('/games/centre', {
    params: options,
  });
  return response.data;
}

export async function getProviderGame(
  providerGameId: string,
  date: string,
  timezone = 'America/Toronto',
): Promise<ProviderGameDetail> {
  const response = await apiClient.get<ProviderGameDetail>(
    `/games/provider/${encodeURIComponent(providerGameId)}`,
    { params: { date, timezone } },
  );
  return response.data;
}

export async function getGame(gameId: number): Promise<GameDetail> {
  const response = await apiClient.get<GameDetail>(`/games/${gameId}`);
  return response.data;
}

export async function getTeamAnalytics(teamId: number): Promise<TeamAnalytics> {
  const response = await apiClient.get<TeamAnalytics>(`/analytics/teams/${teamId}`);
  return response.data;
}

export async function getPlayerAnalytics(playerId: number): Promise<PlayerAnalytics> {
  const response = await apiClient.get<PlayerAnalytics>(`/analytics/players/${playerId}`);
  return response.data;
}

export async function getGameAnalytics(gameId: number): Promise<GameAnalytics> {
  const response = await apiClient.get<GameAnalytics>(`/analytics/games/${gameId}`);
  return response.data;
}
