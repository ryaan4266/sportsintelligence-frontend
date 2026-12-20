import type {
  NcaaComparisonPlayer,
  NcaaPlayerComparisonSelection,
  NcaaSeason,
} from '../types/ncaa';

export const NCAA_COMPARISON_MIN_PLAYERS = 2;
export const NCAA_COMPARISON_MAX_PLAYERS = 3;
export const NCAA_COMPARISON_SEARCH_DEBOUNCE_MS = 300;
export const NCAA_COMPARISON_SEARCH_LIMIT = 8;

export interface NcaaComparisonUrlState {
  selections: NcaaPlayerComparisonSelection[];
  rejectedValues: string[];
}

export function getNcaaComparisonUrlState(
  searchParams: URLSearchParams,
): NcaaComparisonUrlState {
  const selections: NcaaPlayerComparisonSelection[] = [];
  const rejectedValues: string[] = [];
  const keys = new Set<string>();

  for (const value of searchParams.getAll('player')) {
    const match = /^(\d+):(2026|2027)$/.exec(value);
    const athleteId = match ? Number(match[1]) : 0;
    const season = match ? Number(match[2]) as NcaaSeason : null;
    const key = season ? `${athleteId}:${season}` : '';

    if (
      !match ||
      season === null ||
      !Number.isSafeInteger(athleteId) ||
      athleteId <= 0 ||
      keys.has(key) ||
      selections.length >= NCAA_COMPARISON_MAX_PLAYERS
    ) {
      rejectedValues.push(value);
      continue;
    }

    keys.add(key);
    selections.push({ athlete_id: athleteId, season });
  }

  return { selections, rejectedValues };
}

export function getNcaaComparisonSearchParams(
  selections: NcaaPlayerComparisonSelection[],
): URLSearchParams {
  const params = new URLSearchParams();
  for (const selection of selections.slice(0, NCAA_COMPARISON_MAX_PLAYERS)) {
    params.append('player', `${selection.athlete_id}:${selection.season}`);
  }
  return params;
}

export function getNcaaComparisonPath(
  selections: NcaaPlayerComparisonSelection[],
): string {
  const params = getNcaaComparisonSearchParams(selections);
  return `/compare${params.size > 0 ? `?${params.toString()}` : ''}`;
}

export function isDuplicateNcaaComparisonSelection(
  selections: NcaaPlayerComparisonSelection[],
  candidate: NcaaPlayerComparisonSelection,
  ignoredIndex: number | null = null,
): boolean {
  return selections.some(
    (selection, index) =>
      index !== ignoredIndex &&
      selection.athlete_id === candidate.athlete_id &&
      selection.season === candidate.season,
  );
}

export function upsertNcaaComparisonSelection(
  selections: NcaaPlayerComparisonSelection[],
  candidate: NcaaPlayerComparisonSelection,
  replaceIndex: number | null = null,
): NcaaPlayerComparisonSelection[] {
  if (
    isDuplicateNcaaComparisonSelection(selections, candidate, replaceIndex)
  ) {
    return selections;
  }
  if (replaceIndex !== null && selections[replaceIndex]) {
    return selections.map((selection, index) =>
      index === replaceIndex ? candidate : selection,
    );
  }
  if (selections.length >= NCAA_COMPARISON_MAX_PLAYERS) {
    return selections;
  }
  return [...selections, candidate];
}

export function removeNcaaComparisonSelection(
  selections: NcaaPlayerComparisonSelection[],
  index: number,
): NcaaPlayerComparisonSelection[] {
  return selections.filter((_, selectionIndex) => selectionIndex !== index);
}

export function getNcaaComparisonPlayerKey(
  player: Pick<NcaaComparisonPlayer, 'athlete_id' | 'season'>,
): string {
  return `${player.athlete_id}:${player.season}`;
}

export function getNcaaComparisonSelectionKey(
  selection: NcaaPlayerComparisonSelection,
): string {
  return `${selection.athlete_id}:${selection.season}`;
}

export function formatNcaaSeasonLabel(season: number): string {
  return season === 2027 ? '2026–27' : '2025–26';
}
