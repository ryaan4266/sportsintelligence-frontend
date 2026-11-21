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

export interface NcaaPlayerDiscovery extends NcaaRankingPlayer {
  has_statistics: boolean;
  on_roster: boolean;
}

export interface NcaaPlayerDiscoveryResponse {
  methodology_version: string;
  season: number;
  season_status: NcaaSeasonStatus;
  data_cutoff: string | null;
  items: NcaaPlayerDiscovery[];
  pagination: NcaaPagination;
}

export interface NcaaSeasonStatistics {
  games: number | null;
  minutes: number | null;
  points: number | null;
  rebounds: number | null;
  assists: number | null;
  steals: number | null;
  blocks: number | null;
  turnovers: number | null;
  field_goals_attempted: number | null;
  free_throws_attempted: number | null;
  observed_true_shooting: number | null;
}

export interface NcaaImpactComponent {
  key: string;
  label: string;
  observed: number | null;
  baseline: number;
  stabilized: number | null;
  reliability: number;
  global_percentile: number | null;
  position_percentile: number | null;
  effective_percentile: number | null;
  weight: number;
  contribution: number | null;
  direction: 'higher' | 'lower';
}

export interface NcaaApTeamEvidence {
  team_id: number;
  team_name: string;
  entries: number;
  best_rank: number | null;
  null_rank_entries: number;
}

export interface NcaaApContext {
  program_status: ApProgramStatus;
  appeared_in_top_25: boolean;
  teams: NcaaApTeamEvidence[];
  disclaimer: string;
}

export interface NcaaPlayerDetail {
  athlete_id: number;
  display_name: string;
  first_name: string | null;
  last_name: string | null;
  season: number;
  season_status: NcaaSeasonStatus;
  affiliations: NcaaTeamAffiliation[];
  raw_positions: string[];
  position_group: NcaaPositionGroup;
  position_handling: string;
  on_roster: boolean;
  has_statistics: boolean;
  statistics: NcaaSeasonStatistics | null;
  eligible: boolean;
  eligibility_reasons: string[];
  rank: number | null;
  impact_score: number | null;
  impact_percentile: number | null;
  confidence: NcaaSampleConfidence | null;
  components: NcaaImpactComponent[];
  hidden_gem: NcaaHiddenGem | null;
  ap_context: NcaaApContext;
  methodology_version: string;
  snapshot_id: string;
  data_cutoff: string | null;
}

export interface NcaaPlayerProfileBundle {
  selected: NcaaPlayerDetail;
  seasons: NcaaPlayerDetail[];
  historyStatus: 'available' | 'not_found' | 'error';
}

export interface NcaaPlayerComparisonSelection {
  athlete_id: number;
  season: NcaaSeason;
}

export interface NcaaComparisonTotals {
  games: number | null;
  starts: number | null;
  minutes: number | null;
  points: number | null;
  rebounds: number | null;
  offensive_rebounds: number | null;
  defensive_rebounds: number | null;
  assists: number | null;
  steals: number | null;
  blocks: number | null;
  turnovers: number | null;
  fouls: number | null;
}

export interface NcaaComparisonPer40 {
  points: number | null;
  rebounds: number | null;
  offensive_rebounds: number | null;
  defensive_rebounds: number | null;
  assists: number | null;
  steals: number | null;
  blocks: number | null;
  turnovers: number | null;
  fouls: number | null;
}

export interface NcaaShootingLine {
  made: number | null;
  attempted: number | null;
  percentage: number | null;
}

export interface NcaaComparisonShooting {
  field_goals: NcaaShootingLine;
  two_point: NcaaShootingLine;
  three_point: NcaaShootingLine;
  free_throws: NcaaShootingLine;
  observed_true_shooting: number | null;
  stabilized_true_shooting: number | null;
}

export interface NcaaComparisonPopulation {
  season: number;
  season_status: NcaaSeasonStatus;
  snapshot_id: string;
  data_cutoff: string | null;
  eligible_population: number;
  ineligible_population: number;
  percentile_population: string;
}

export interface NcaaComparisonPolicy {
  impact_score_comparison: 'same_season_only';
  universal_winner: 'not_calculated';
  null_handling: 'preserved';
}

export interface NcaaComparisonPlayer {
  athlete_id: number;
  display_name: string;
  season: number;
  season_status: NcaaSeasonStatus;
  affiliations: NcaaTeamAffiliation[];
  raw_positions: string[];
  position_group: NcaaPositionGroup;
  position_handling: string;
  on_roster: boolean;
  has_statistics: boolean;
  statistics: NcaaComparisonTotals | null;
  per_40: NcaaComparisonPer40 | null;
  shooting: NcaaComparisonShooting | null;
  eligible: boolean;
  eligibility_reasons: string[];
  provisional: boolean;
  rank: number | null;
  impact_score: number | null;
  impact_percentile: number | null;
  confidence: NcaaSampleConfidence | null;
  components: NcaaImpactComponent[];
  hidden_gem: NcaaHiddenGem | null;
  methodology_version: string;
  snapshot_id: string;
  data_cutoff: string | null;
}

export interface NcaaPlayerComparisonResponse {
  methodology_version: string;
  same_season: boolean;
  policy: NcaaComparisonPolicy;
  populations: NcaaComparisonPopulation[];
  warnings: string[];
  players: NcaaComparisonPlayer[];
}

export interface NcaaMethodologyComponent {
  key: string;
  label: string;
  weight: number;
  direction: 'higher' | 'lower';
}

export interface NcaaEligibilityThreshold {
  season: number;
  minimum_games: number;
  minimum_minutes: number;
  status: NcaaSeasonStatus;
}

export interface NcaaAvailableSeason {
  season: number;
  label: string;
  is_current: boolean;
  status: NcaaSeasonStatus;
  data_cutoff: string | null;
}

export interface NcaaMethodologyResponse {
  methodology_version: string;
  components: NcaaMethodologyComponent[];
  minute_stabilization: number;
  shooting_possession_stabilization: number;
  global_percentile_weight: number;
  position_percentile_weight: number;
  percentile_population: string;
  tie_breaking: string;
  eligibility: NcaaEligibilityThreshold[];
  available_seasons: NcaaAvailableSeason[];
  hidden_gem_impact_percentile: number;
  hidden_gem_conference_percentile: number;
  ap_visibility_disclaimer: string;
}
