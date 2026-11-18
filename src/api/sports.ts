import apiClient from './client';
import type {
  Player,
  PlayerDirectoryResponse,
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
