import type {
  Player,
  PlayerActivityStatus,
  PlayerSummary,
} from '../types/sports';

export interface PlayerProfilePresentation {
  description: string;
  division: string;
  eyebrow: string;
  jersey: string;
  teamAbbreviation: string;
}

export function formatJerseyNumber(jerseyNumber: number | null): string {
  return jerseyNumber === null ? 'N/A' : `#${jerseyNumber}`;
}

export function getPlayerProfilePresentation(
  player: Player,
): PlayerProfilePresentation {
  const jersey = formatJerseyNumber(player.jersey_number);

  if (!player.team) {
    return {
      description: 'No verified team association is available',
      division: 'N/A',
      eyebrow: `${player.position} · ${jersey}`,
      jersey,
      teamAbbreviation: 'Unverified',
    };
  }

  const isVerifiedCurrent =
    player.team_affiliation_status === 'verified_current';

  return {
    description: `${isVerifiedCurrent ? 'Verified current team' : 'Catalog team association'}: ${player.team.city} ${player.team.name}`,
    division: player.team.division,
    eyebrow: `${player.position} · ${jersey}`,
    jersey,
    teamAbbreviation: player.team.abbreviation,
  };
}

export function getPlayerActivityStatus(
  player: Pick<PlayerSummary, 'activity_status'> & { is_active?: boolean },
): PlayerActivityStatus {
  if (player.activity_status) return player.activity_status;
  return player.is_active === true ? 'verified_active' : 'unverified';
}

export function getPlayerActivityLabel(
  player: Pick<PlayerSummary, 'activity_status'> & { is_active?: boolean },
): string {
  const status = getPlayerActivityStatus(player);
  if (status === 'verified_active') return 'Active status verified';
  if (status === 'verified_inactive') return 'Inactive status verified';
  return 'Current status unverified';
}

export function getPlayerTeamLabel(player: Player): string {
  if (!player.team) return 'No verified team association';
  if (player.team_affiliation_status === 'verified_current') {
    return 'Verified current team';
  }
  return 'Historical or unverified association';
}
