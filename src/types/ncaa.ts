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

export type NcaaBreakoutEligibilityStatus =
  | 'ELIGIBLE'
  | 'INSUFFICIENT_RECENT'
  | 'INSUFFICIENT_BASELINE'
  | 'EXCLUDED_DATA_QUALITY';
export type NcaaBreakoutScoreStatus =
  | 'SCORED'
  | 'INSUFFICIENT_EVIDENCE'
  | 'INSUFFICIENT_POPULATION';
export type NcaaBreakoutConfidenceLevel = 'low' | 'medium' | 'high';
export type NcaaBreakoutTier = 'PRIORITY_REVIEW' | 'WATCH' | 'MONITOR';
export type NcaaBreakoutEligibilityClass =
  | 'priority'
  | 'standard'
  | 'provisional'
  | 'insufficient';

export interface NcaaBreakoutTeam {
  team_id: number;
  team_name: string;
}

export interface NcaaBreakoutConfidence {
  value: number;
  level: NcaaBreakoutConfidenceLevel;
  provisional: boolean;
}

export interface NcaaBreakoutSample {
  games: number;
  minutes: number;
  first_game_at: string | null;
  last_game_at: string | null;
  team_ids: number[];
}

export interface NcaaBreakoutWindow extends NcaaBreakoutSample {
  points: number;
  rebounds: number;
  assists: number;
  steals: number;
  blocks: number;
  turnovers: number;
  field_goals_made: number;
  field_goals_attempted: number;
  three_point_made: number;
  three_point_attempted: number;
  free_throws_made: number;
  free_throws_attempted: number;
  shot_opportunities: number;
  points_per_40: number | null;
  assists_per_40: number | null;
  rebounds_per_40: number | null;
  steals_per_40: number | null;
  blocks_per_40: number | null;
  turnovers_per_40: number | null;
  true_shooting: number;
  true_shooting_used_prior: boolean;
}

export interface NcaaBreakoutMetric {
  code: string;
  label: string;
  direction: 'higher' | 'lower';
  unit: string;
  weight: number;
  baseline_value: number;
  recent_value: number;
  directional_delta: number;
  paired_reliability: number;
  improvement_value: number;
  improvement_percentile: number;
  improvement_contribution: number;
  stabilized_recent: number;
  quality_percentile: number;
  quality_contribution: number;
}

export interface NcaaBreakoutLeaveOneOut {
  omitted_game_id: number;
  improvement: number;
}

export interface NcaaBreakoutPersistence {
  iterations: number;
  positive_count: number;
  minimum_improvement: number;
  maximum_drop: number;
  outlier_sensitive: boolean;
  values: NcaaBreakoutLeaveOneOut[];
}

export interface NcaaBreakoutExplanation {
  code: string;
  importance: 'primary' | 'supporting';
  metric: string;
  baseline: number;
  recent: number;
  delta: number;
  unit: string;
  contribution: number;
  message: string;
}

export interface NcaaBreakoutCohort {
  candidate_athletes: number;
  eligible_athletes: number;
  insufficient_athletes: number;
  excluded_data_quality_athletes: number;
  provisional_athletes: number;
  priority_eligible_athletes: number;
  scored_athletes: number;
  null_score_athletes: number;
  low_confidence_athletes: number;
  medium_confidence_athletes: number;
  high_confidence_athletes: number;
  invalid_player_observations: number;
  coverage_excluded_player_observations: number;
  minimum_score: number | null;
  maximum_score: number | null;
}

export interface NcaaBreakoutMetadata {
  methodology_version: string;
  coverage_policy_version: string;
  season: number;
  evaluation_cutoff: string;
  latest_source_game_at: string | null;
  is_demo_snapshot?: boolean;
  cutoff_policy: string;
  cutoff_semantics: string;
  pipeline_status: 'COMPLETE' | 'EMPTY_VALID_COHORT';
  snapshot_status: 'COMPLETE' | 'INSUFFICIENT_POPULATION' | null;
  snapshot_id: string | null;
  input_fingerprint: string | null;
  source_games: number;
  source_player_rows: number;
  qualifying_population_rows: number;
  cohort: NcaaBreakoutCohort;
  game_exclusion_counts: Record<string, number>;
  known_quarantined_games: number;
  known_partial_games: number;
  recovered_games: number;
  percentile_population: string | null;
  tie_breaking: string | null;
  rounding: string | null;
  score_interpretation: string;
  research_status: string;
  filtering_policy: string;
  team_filter_semantics: string;
  provenance_limitation: string;
  team_options: NcaaBreakoutTeam[];
}

export interface NcaaBreakoutPlayer {
  athlete_id: number;
  display_name: string;
  season: number;
  eligibility_status: NcaaBreakoutEligibilityStatus;
  eligibility_class: NcaaBreakoutEligibilityClass;
  score_status: NcaaBreakoutScoreStatus;
  score: number | null;
  rank: number | null;
  tier: NcaaBreakoutTier | null;
  provisional: boolean;
  standard_sample: boolean;
  priority_eligible: boolean;
  confidence: NcaaBreakoutConfidence | null;
  improvement: number | null;
  current_quality: number | null;
  opportunity: number | null;
  recent_sample: NcaaBreakoutSample | null;
  baseline_sample: NcaaBreakoutSample | null;
  recent_teams: NcaaBreakoutTeam[];
  primary_reason: string | null;
  warnings: string[];
}

export interface NcaaBreakoutLeaderboardResponse {
  metadata: NcaaBreakoutMetadata;
  items: NcaaBreakoutPlayer[];
  pagination: NcaaPagination;
}

export interface NcaaBreakoutPlayerDetail extends NcaaBreakoutPlayer {
  metadata: NcaaBreakoutMetadata;
  eligibility_reasons: string[];
  exclusion_counts: Record<string, number>;
  raw_opportunity: number | null;
  opportunity_gate: number | null;
  latent_evidence: number | null;
  recent_statistics: NcaaBreakoutWindow | null;
  baseline_statistics: NcaaBreakoutWindow | null;
  metrics: NcaaBreakoutMetric[];
  persistence: NcaaBreakoutPersistence | null;
  efficiency_guard_failed: boolean;
  explanations: NcaaBreakoutExplanation[];
  data_quality_limitations: string[];
}
