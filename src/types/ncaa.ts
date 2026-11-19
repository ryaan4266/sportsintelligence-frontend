export type NcaaSeason = 2026 | 2027;
export type NcaaSeasonStatus = 'completed' | 'provisional';
export type NcaaPositionGroup = 'Guard' | 'Forward' | 'Center' | 'Unknown';
export type NcaaConfidenceLevel = 'limited' | 'moderate' | 'high';
export type ApProgramStatus =
  | 'top_25_program'
  | 'ap_entry_without_top_25'
  | 'no_ap_entry';

export interface NcaaPagination {
  total: number;
  limit: number;
  offset: number;
  has_more: boolean;
}

export interface NcaaTeamAffiliation {
  team_id: number;
  team_name: string;
  conference: string | null;
  jersey: string | null;
  roster_position: string | null;
  height_inches: number | null;
  weight_pounds: number | null;
}

export interface NcaaSampleConfidence {
  level: NcaaConfidenceLevel;
  overall_reliability: number;
  minute_reliability: number;
  shooting_reliability: number;
  provisional: boolean;
}

export interface NcaaHiddenGem {
  qualifies: boolean;
  provisional: boolean;
  impact_percentile: number | null;
  minimum_conference_percentile: number | null;
  ap_program_status: ApProgramStatus;
  reasons: string[];
  disclaimer: string;
}

export interface NcaaRankingPlayer {
  athlete_id: number;
  display_name: string;
  season: number;
  season_status: NcaaSeasonStatus;
  rank: number | null;
  impact_score: number | null;
  impact_percentile: number | null;
  eligible: boolean;
  eligibility_reasons: string[];
  position_group: NcaaPositionGroup;
  raw_positions: string[];
  games: number | null;
  minutes: number | null;
  affiliations: NcaaTeamAffiliation[];
  confidence: NcaaSampleConfidence | null;
  hidden_gem: NcaaHiddenGem | null;
}

export interface NcaaRankingMetadata {
  methodology_version: string;
  snapshot_id: string;
  season: number;
  season_status: NcaaSeasonStatus;
  data_cutoff: string | null;
  eligible_population: number;
  ineligible_population: number;
  percentile_population: string;
  tie_breaking: string;
}

export interface NcaaRankingsResponse {
  metadata: NcaaRankingMetadata;
  items: NcaaRankingPlayer[];
  pagination: NcaaPagination;
}
