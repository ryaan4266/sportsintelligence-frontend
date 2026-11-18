export const PLAYER_DIRECTORY_PAGE_SIZE = 50;
export const PLAYER_SEARCH_DEBOUNCE_MS = 300;

export interface PlayerDirectoryControlsState {
  search: string;
  teamId: number | undefined;
  offset: number;
}

export type PlayerDirectoryControlsAction =
  | { type: 'searchChanged'; search: string }
  | { type: 'teamChanged'; teamId: number | undefined }
  | { type: 'pageChanged'; offset: number };

export const initialPlayerDirectoryControls: PlayerDirectoryControlsState = {
  search: '',
  teamId: undefined,
  offset: 0,
};

export function playerDirectoryControlsReducer(
  state: PlayerDirectoryControlsState,
  action: PlayerDirectoryControlsAction,
): PlayerDirectoryControlsState {
  switch (action.type) {
    case 'searchChanged':
      return { ...state, search: action.search, offset: 0 };
    case 'teamChanged':
      return { ...state, teamId: action.teamId, offset: 0 };
    case 'pageChanged':
      return { ...state, offset: Math.max(0, action.offset) };
  }
}

export function hasPreviousPlayerPage(offset: number): boolean {
  return offset > 0;
}

export function hasNextPlayerPage(
  offset: number,
  limit: number,
  total: number,
): boolean {
  return offset + limit < total;
}

export function getPreviousPlayerPageOffset(
  offset: number,
  limit: number,
): number {
  return Math.max(0, offset - limit);
}

export function getNextPlayerPageOffset(offset: number, limit: number): number {
  return offset + limit;
}
