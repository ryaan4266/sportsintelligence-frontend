export interface TeamSummary {
  id: number;
  name: string;
  city: string;
  abbreviation: string;
  conference: string;
  division: string;
}

export interface PlayerSummary {
  id: number;
  first_name: string;
  last_name: string;
  position: string;
  jersey_number: number | null;
  team_id: number | null;
  activity_status?: PlayerActivityStatus;
  team_affiliation_status?: TeamAffiliationStatus;
}

export interface Player extends PlayerSummary {
  team: TeamSummary | null;
  is_active?: boolean;
}

export interface PlayerDirectoryItem extends Player {
  is_active: boolean;
}

export type PlayerActivityStatus =
  | 'verified_active'
  | 'verified_inactive'
  | 'unverified';

export type TeamAffiliationStatus =
  | 'verified_current'
  | 'historical_or_unverified'
  | 'unaffiliated_or_unknown';

export interface PlayerDirectoryResponse {
  items: PlayerDirectoryItem[];
  total: number;
  limit: number;
  offset: number;
}

export interface TeamDetail extends TeamSummary {
  players: PlayerSummary[];
  roster_status?: 'verified' | 'unverified';
  roster_note?: string;
}

export interface Game {
  id: number;
  home_team_id: number;
  away_team_id: number;
  home_score: number | null;
  away_score: number | null;
  game_date: string;
  status: string;
  period?: number | null;
  clock?: string | null;
  is_postponed?: boolean;
  provider_updated_at?: string | null;
  home_team: TeamSummary;
  away_team: TeamSummary;
}

export interface GameCentreTeam {
  id: number | null;
  external_id: string | null;
  name: string;
  city: string;
  abbreviation: string;
}

export interface GameCentreGame {
  id: number | null;
  provider: string | null;
  provider_external_id: string | null;
  game_date: string;
  status: string;
  period: number | null;
  clock: string | null;
  is_postponed: boolean;
  home_score: number | null;
  away_score: number | null;
  home_team: GameCentreTeam;
  away_team: GameCentreTeam;
  last_refreshed_at: string | null;
  data_source: 'provider' | 'provider_cache' | 'database';
}

export interface GameCentreResponse {
  date: string;
  timezone: string;
  season: number;
  season_label: string;
  items: GameCentreGame[];
  total: number;
  limit: number;
  offset: number;
  refreshed_at: string | null;
  is_stale: boolean;
  refresh_interval_seconds: number;
  warning: string | null;
}

export interface ProviderGameDetail extends GameCentreGame {
  player_statistics_available: false;
  player_statistics_note: string;
}

export interface PlayerGameStat {
  id: number;
  player_id: number;
  game_id: number;
  team_id: number | null;
  points: number;
  rebounds: number;
  assists: number;
  steals: number;
  blocks: number;
  turnovers: number;
  minutes: string;
  player: PlayerSummary;
}

export interface GameDetail extends Game {
  player_stats: PlayerGameStat[];
}

export interface TeamAnalytics {
  team_id: number;
  games_played: number;
  total_wins: number;
  total_losses: number;
  win_percentage: number;
  average_points_scored: number;
  average_points_allowed: number;
  average_point_differential: number;
  availability?: 'available' | 'unavailable';
  availability_reason?: string | null;
}

export interface PlayerAnalytics {
  player_id: number;
  games_played: number;
  points_per_game: number;
  rebounds_per_game: number;
  assists_per_game: number;
  steals_per_game: number;
  turnovers_per_game: number;
  recent_five_points_per_game: number;
  availability?: 'available' | 'unavailable';
  availability_reason?: string | null;
}

export type StatCategory = 'points' | 'rebounds' | 'assists' | 'steals' | 'blocks';

export interface PlayerAnalyticsLeader {
  player_id: number;
  player_name: string;
  team_id: number | null;
}

export interface PlayerStatLeader extends PlayerAnalyticsLeader {
  category: StatCategory;
  value: number;
}

export interface StatisticalAdvantage {
  category: StatCategory;
  leading_player: PlayerAnalyticsLeader;
  leading_value: number;
  runner_up_value: number;
  advantage_margin: number;
}

export interface GameTeamComparison {
  home_team_id: number;
  away_team_id: number;
  home_team_points: number | null;
  away_team_points: number | null;
  winning_team_id: number | null;
  final_point_differential: number | null;
}

export interface GameAnalytics {
  game_id: number;
  top_scorer: PlayerStatLeader | null;
  biggest_individual_statistical_advantage: StatisticalAdvantage | null;
  team_comparison: GameTeamComparison;
  player_statistics_available?: boolean;
  player_statistics_note?: string | null;
}
