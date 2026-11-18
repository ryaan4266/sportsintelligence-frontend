import type { GameCentreGame } from '../types/sports.ts';

export const TORONTO_TIMEZONE = 'America/Toronto';

export type GameState = 'live' | 'scheduled' | 'final' | 'postponed';

export function dateInToronto(now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TORONTO_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}

export function isIsoDate(value: string | null): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().startsWith(value);
}

export function shiftIsoDate(value: string, days: number): string {
  const parsed = new Date(`${value}T12:00:00Z`);
  parsed.setUTCDate(parsed.getUTCDate() + days);
  return parsed.toISOString().slice(0, 10);
}

export function relativeDateLabel(value: string, today = dateInToronto()): string {
  if (value === today) return 'Today';
  if (value === shiftIsoDate(today, 1)) return 'Tomorrow';
  if (value === shiftIsoDate(today, -1)) return 'Yesterday';
  return new Intl.DateTimeFormat('en-CA', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${value}T12:00:00Z`));
}

export function gameState(game: Pick<GameCentreGame, 'status' | 'is_postponed'>): GameState {
  if (game.is_postponed || game.status.toLowerCase().includes('postpon')) {
    return 'postponed';
  }
  const status = game.status.toLowerCase();
  if (status === 'completed' || status === 'final') return 'final';
  if (status === 'in_progress' || status === 'live') return 'live';
  return 'scheduled';
}

export function gameSituation(
  game: Pick<GameCentreGame, 'status' | 'period' | 'clock' | 'is_postponed'>,
): string {
  const state = gameState(game);
  if (state === 'postponed') return 'Postponed';
  if (state === 'final') return game.period && game.period > 4 ? `Final · ${game.period - 4}OT` : 'Final';
  if (state === 'scheduled') return 'Scheduled';
  const period = game.period
    ? game.period <= 4
      ? `Q${game.period}`
      : `${game.period - 4}OT`
    : 'Live';
  return game.clock ? `${period} · ${game.clock}` : period;
}

export function formatTipoff(value: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: TORONTO_TIMEZONE,
    timeZoneName: 'short',
  }).format(new Date(value));
}

export function formatFreshness(value: string | null): string {
  if (!value) return 'Refresh time unavailable';
  return `Updated ${new Intl.DateTimeFormat('en-CA', {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    timeZone: TORONTO_TIMEZONE,
    timeZoneName: 'short',
  }).format(new Date(value))}`;
}

export function groupGames(games: GameCentreGame[]): Record<GameState, GameCentreGame[]> {
  return games.reduce<Record<GameState, GameCentreGame[]>>(
    (groups, game) => {
      groups[gameState(game)].push(game);
      return groups;
    },
    { live: [], scheduled: [], final: [], postponed: [] },
  );
}

export function gameDetailPath(game: GameCentreGame, date: string): string {
  if (game.provider_external_id) {
    return `/games/provider/${encodeURIComponent(game.provider_external_id)}?date=${date}&timezone=${encodeURIComponent(TORONTO_TIMEZONE)}`;
  }
  return game.id ? `/games/${game.id}` : '/games';
}
