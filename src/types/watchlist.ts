import type {
  NcaaBreakoutConfidence,
  NcaaBreakoutEligibilityClass,
  NcaaBreakoutEligibilityStatus,
  NcaaBreakoutScoreStatus,
  NcaaBreakoutTeam,
  NcaaBreakoutTier,
  NcaaPagination,
  NcaaSeason,
} from './ncaa';

export interface NcaaWatchlistBreakoutSummary {
  season: number;
  evaluation_cutoff: string;
  is_demo_snapshot?: boolean;
  eligibility_status: NcaaBreakoutEligibilityStatus;
  eligibility_class: NcaaBreakoutEligibilityClass;
  score_status: NcaaBreakoutScoreStatus;
  score: number | null;
  rank: number | null;
  tier: NcaaBreakoutTier | null;
  confidence: NcaaBreakoutConfidence | null;
  provisional: boolean;
}

export interface NcaaWatchlistEntry {
  athlete_id: number;
  display_name: string;
  saved_at: string;
  season: NcaaSeason;
  teams: NcaaBreakoutTeam[];
  breakout_summary: NcaaWatchlistBreakoutSummary | null;
}

export interface NcaaWatchlistResponse {
  season: NcaaSeason;
  breakout_status: 'available' | 'temporarily_unavailable';
  items: NcaaWatchlistEntry[];
  pagination: NcaaPagination;
}

export interface NcaaWatchlistStatus {
  athlete_id: number;
  saved: boolean;
  saved_at: string | null;
}
