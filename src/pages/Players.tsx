import { useEffect, useReducer, useState } from 'react';
import { getPlayers, getTeams } from '../api/sports';
import { PageHeader } from '../components/PageHeader';
import { PlayerCard } from '../components/cards/PlayerCard';
import { EmptyState, ErrorState, LoadingState } from '../components/status/RequestStates';
import { useApiResource } from '../hooks/useApiResource';
import type { PlayerDirectoryResponse, TeamSummary } from '../types/sports';
import {
  getNextPlayerPageOffset,
  getPreviousPlayerPageOffset,
  hasNextPlayerPage,
  hasPreviousPlayerPage,
  initialPlayerDirectoryControls,
  PLAYER_DIRECTORY_PAGE_SIZE,
  PLAYER_SEARCH_DEBOUNCE_MS,
  playerDirectoryControlsReducer,
} from '../utils/playerDirectory';

export function Players() {
  const [controls, dispatch] = useReducer(
    playerDirectoryControlsReducer,
    initialPlayerDirectoryControls,
  );
  const [debouncedSearch, setDebouncedSearch] = useState('');

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDebouncedSearch(controls.search.trim());
    }, PLAYER_SEARCH_DEBOUNCE_MS);

    return () => window.clearTimeout(timeoutId);
  }, [controls.search]);

  const { data, error, isLoading } = useApiResource(
    () =>
      getPlayers({
        limit: PLAYER_DIRECTORY_PAGE_SIZE,
        offset: controls.offset,
        search: debouncedSearch || undefined,
        teamId: controls.teamId,
      }),
    [controls.offset, controls.teamId, debouncedSearch],
  );
  const {
    data: teams,
    error: teamsError,
    isLoading: areTeamsLoading,
  } = useApiResource(getTeams);

  return (
    <PlayersView
      data={data}
      error={error}
      isLoading={isLoading}
      teams={teams}
      teamsError={teamsError}
      areTeamsLoading={areTeamsLoading}
      search={controls.search}
      selectedTeamId={controls.teamId}
      onSearchChange={(search) => dispatch({ type: 'searchChanged', search })}
      onTeamChange={(teamId) => dispatch({ type: 'teamChanged', teamId })}
      onPageChange={(offset) => dispatch({ type: 'pageChanged', offset })}
    />
  );
}

interface PlayersViewProps {
  data: PlayerDirectoryResponse | null;
  error: string | null;
  isLoading: boolean;
  teams: TeamSummary[] | null;
  teamsError: string | null;
  areTeamsLoading: boolean;
  search: string;
  selectedTeamId: number | undefined;
  onSearchChange: (search: string) => void;
  onTeamChange: (teamId: number | undefined) => void;
  onPageChange: (offset: number) => void;
}

export function PlayersView({
  data,
  error,
  isLoading,
  teams,
  teamsError,
  areTeamsLoading,
  search,
  selectedTeamId,
  onSearchChange,
  onTeamChange,
  onPageChange,
}: PlayersViewProps) {
  const hasPreviousPage = data
    ? hasPreviousPlayerPage(data.offset)
    : false;
  const hasNextPage = data
    ? hasNextPlayerPage(data.offset, data.limit, data.total)
    : false;
  const resultStart = data && data.total > 0 ? data.offset + 1 : 0;
  const resultEnd = data
    ? Math.min(data.offset + data.items.length, data.total)
    : 0;

  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Historical Player Catalog"
        title="NBA Player Database"
        description="Search provider-backed NBA player records. Team associations may be historical, and current activity is shown only when verified."
      />

      <p className="mt-5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">
        This catalog is not a current-roster directory. “Unverified” does not mean
        retired or inactive.
      </p>

      <div className="mt-8 grid gap-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-[minmax(0,1fr)_minmax(12rem,0.4fr)]">
        <label className="text-sm font-semibold text-slate-700">
          Search by player name
          <input
            type="search"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search players"
            className="mt-2 block w-full rounded-md border border-slate-300 px-3 py-2 font-normal text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
          />
        </label>

        <label className="text-sm font-semibold text-slate-700">
          Team
          <select
            value={selectedTeamId ?? ''}
            disabled={areTeamsLoading || Boolean(teamsError)}
            onChange={(event) =>
              onTeamChange(
                event.target.value ? Number(event.target.value) : undefined,
              )
            }
            className="mt-2 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-normal text-slate-950 outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100 disabled:cursor-not-allowed disabled:bg-slate-100"
          >
            <option value="">All teams</option>
            {teams?.map((team) => (
              <option key={team.id} value={team.id}>
                {team.city} {team.name}
              </option>
            ))}
          </select>
          {teamsError ? (
            <span className="mt-2 block font-normal text-amber-700">
              Team filter unavailable.
            </span>
          ) : null}
        </label>
      </div>

      <div className="mt-8" aria-live="polite">
        {isLoading ? <LoadingState label="Loading players..." /> : null}
        {error ? <ErrorState message={error} /> : null}
        {!isLoading && !error && data ? (
          <>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600">
              <p className="font-semibold text-slate-950">
                {data.total.toLocaleString()}{' '}
                {data.total === 1 ? 'player' : 'players'}
              </p>
              {data.total > 0 ? (
                <p>
                  Showing {resultStart.toLocaleString()}–
                  {resultEnd.toLocaleString()}
                </p>
              ) : null}
            </div>

            {data.items.length === 0 ? (
              <EmptyState
                title="No players found"
                description="No players match the current search and team filters. Try adjusting or clearing them."
              />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {data.items.map((player) => (
                  <PlayerCard key={player.id} player={player} />
                ))}
              </div>
            )}

            <nav
              className="mt-8 flex items-center justify-between gap-4"
              aria-label="Player directory pagination"
            >
              <button
                type="button"
                disabled={!hasPreviousPage}
                onClick={() =>
                  onPageChange(
                    getPreviousPlayerPageOffset(data.offset, data.limit),
                  )
                }
                className="rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={!hasNextPage}
                onClick={() =>
                  onPageChange(getNextPlayerPageOffset(data.offset, data.limit))
                }
                className="rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent"
              >
                Next
              </button>
            </nav>
          </>
        ) : null}
      </div>
    </section>
  );
}
