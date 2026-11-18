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
