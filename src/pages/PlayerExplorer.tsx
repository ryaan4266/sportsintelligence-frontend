import {
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from 'react';
import { useLocation, useSearchParams } from 'react-router';
import { getNcaaPlayers } from '../api/ncaa';
import { PageHeader } from '../components/PageHeader';
import { NcaaPlayerCard } from '../components/cards/NcaaPlayerCard';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '../components/status/RequestStates';
import { useApiResource } from '../hooks/useApiResource';
import type {
  NcaaPlayerDiscoveryResponse,
  NcaaPositionGroup,
  NcaaSeason,
} from '../types/ncaa';
import {
  getNcaaPlayerControlsFromSearchParams,
  getNcaaPlayerSearchParams,
  NCAA_PLAYER_PAGE_SIZE,
  NCAA_PLAYER_SEARCH_DEBOUNCE_MS,
  ncaaPlayerControlsReducer,
  type NcaaPlayerControlsAction,
  type NcaaPlayerControlsState,
} from '../utils/ncaaPlayers';

const POSITION_OPTIONS: NcaaPositionGroup[] = [
  'Guard',
  'Forward',
  'Center',
  'Unknown',
];

export function PlayerExplorer() {
  const [searchParams, setSearchParams] = useSearchParams();
  const controls = useMemo(
    () => getNcaaPlayerControlsFromSearchParams(searchParams),
    [searchParams],
  );
  const [debouncedSearch, setDebouncedSearch] = useState(controls.search.trim());
  const [conferenceDraft, setConferenceDraft] = useState(controls.conference);

  function updateControls(
    action: NcaaPlayerControlsAction,
    options: { replace?: boolean } = {},
  ) {
    setSearchParams(
      getNcaaPlayerSearchParams(ncaaPlayerControlsReducer(controls, action)),
      options,
    );
  }

  useEffect(() => {
    setConferenceDraft(controls.conference);
  }, [controls.conference]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDebouncedSearch(controls.search.trim());
    }, NCAA_PLAYER_SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timeoutId);
  }, [controls.search]);

  const { data, error, isLoading, retry } = useApiResource(
    (signal) =>
      getNcaaPlayers({
        season: controls.season,
        limit: NCAA_PLAYER_PAGE_SIZE,
        offset: controls.offset,
        search: debouncedSearch || undefined,
        conference: controls.conference || undefined,
        position: controls.position,
        eligibleOnly: false,
        signal,
      }),
    [
      controls.season,
      controls.offset,
      controls.conference,
      controls.position,
      debouncedSearch,
    ],
  );

  function handleSeasonChange(season: NcaaSeason) {
    setConferenceDraft('');
    updateControls({ type: 'seasonChanged', season });
  }

  function handleConferenceSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    updateControls({ type: 'conferenceChanged', conference: conferenceDraft });
  }

  function clearFilters() {
    setConferenceDraft('');
    updateControls({ type: 'filtersCleared' });
  }

  return (
    <PlayerExplorerView
      data={data}
      error={error}
      isLoading={isLoading}
      controls={controls}
      conferenceDraft={conferenceDraft}
      onSeasonChange={handleSeasonChange}
      onSearchChange={(search) =>
        updateControls({ type: 'searchChanged', search }, { replace: true })
      }
      onConferenceDraftChange={setConferenceDraft}
      onConferenceSubmit={handleConferenceSubmit}
      onPositionChange={(position) =>
        updateControls({ type: 'positionChanged', position })
      }
      onPageChange={(offset) => updateControls({ type: 'pageChanged', offset })}
      onClearFilters={clearFilters}
      onRetry={retry}
    />
  );
}

interface PlayerExplorerViewProps {
  data: NcaaPlayerDiscoveryResponse | null;
  error: string | null;
  isLoading: boolean;
  controls: NcaaPlayerControlsState;
  conferenceDraft: string;
  onSeasonChange: (season: NcaaSeason) => void;
  onSearchChange: (search: string) => void;
  onConferenceDraftChange: (conference: string) => void;
  onConferenceSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onPositionChange: (position: NcaaPositionGroup | undefined) => void;
  onPageChange: (offset: number) => void;
  onClearFilters: () => void;
  onRetry: () => void;
}

export function PlayerExplorerView({
  data,
  error,
  isLoading,
  controls,
  conferenceDraft,
  onSeasonChange,
  onSearchChange,
  onConferenceDraftChange,
  onConferenceSubmit,
  onPositionChange,
  onPageChange,
  onClearFilters,
  onRetry,
}: PlayerExplorerViewProps) {
  const location = useLocation();
  const returnTo =
    location.pathname === '/players'
      ? `${location.pathname}${location.search}`
      : undefined;
  const conferenceSuggestions = useMemo(
    () =>
      Array.from(
        new Set(
          (data?.items ?? []).flatMap((player) =>
            player.affiliations
              .map((affiliation) => affiliation.conference)
              .filter((conference): conference is string => Boolean(conference)),
          ),
        ),
      ).sort(),
    [data],
  );
  const hasFilters = Boolean(
    controls.search || controls.conference || controls.position,
  );
  const total = data?.pagination.total ?? 0;
  const resultStart = total > 0 ? (data?.pagination.offset ?? 0) + 1 : 0;
  const resultEnd = data
    ? Math.min(data.pagination.offset + data.items.length, total)
    : 0;
  const currentPage = data
    ? Math.floor(data.pagination.offset / data.pagination.limit) + 1
    : 1;
  const pageCount = data
    ? Math.max(1, Math.ceil(total / data.pagination.limit))
    : 1;

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <PageHeader
        eyebrow="NCAA player discovery"
        title="Player Explorer"
        description="Search verified Division I player records, including rostered athletes who do not yet have season statistics or an Impact Score."
      />

      {controls.season === 2027 ? (
        <p className="mt-6 rounded-lg border border-violet-200 bg-violet-50 px-4 py-3 text-sm text-violet-950">
          <span className="font-semibold">2027 records are provisional.</span>{' '}
          Current-season statistics, eligibility, and Impact Scores can change as
          the sample grows.
        </p>
      ) : null}

      <div className="mt-8 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-[0.7fr_1.3fr_1fr_0.8fr]">
          <label className="text-sm font-semibold text-slate-700">
            Season
            <select
              value={controls.season}
              onChange={(event) =>
                onSeasonChange(Number(event.target.value) as NcaaSeason)
              }
              className="mt-2 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-normal text-slate-950 outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
            >
              <option value={2027}>2026–27 (current)</option>
              <option value={2026}>2025–26</option>
            </select>
          </label>

          <label className="text-sm font-semibold text-slate-700">
            Search by player name
            <input
              type="search"
              value={controls.search}
              maxLength={100}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Search verified names"
              className="mt-2 block w-full rounded-md border border-slate-300 px-3 py-2 font-normal text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
            />
          </label>

          <form onSubmit={onConferenceSubmit} className="text-sm font-semibold text-slate-700">
            <label htmlFor="player-conference-filter">Conference abbreviation</label>
            <div className="mt-2 flex gap-2">
              <input
                id="player-conference-filter"
                list="player-conference-suggestions"
                maxLength={30}
                value={conferenceDraft}
                onChange={(event) =>
                  onConferenceDraftChange(event.target.value.toUpperCase())
                }
                placeholder="e.g. ACC"
                className="block min-w-0 flex-1 rounded-md border border-slate-300 px-3 py-2 font-normal uppercase text-slate-950 outline-none transition placeholder:normal-case placeholder:text-slate-400 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
              />
              <button
                type="submit"
                className="rounded-md border border-slate-300 px-3 py-2 font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                Apply
              </button>
            </div>
            <datalist id="player-conference-suggestions">
              {conferenceSuggestions.map((conference) => (
                <option key={conference} value={conference} />
              ))}
            </datalist>
            <span className="mt-2 block font-normal text-slate-500">
              Suggestions reflect this result page, not a complete directory.
            </span>
          </form>

          <label className="text-sm font-semibold text-slate-700">
            Position group
            <select
              value={controls.position ?? ''}
              onChange={(event) =>
                onPositionChange(
                  (event.target.value || undefined) as
                    | NcaaPositionGroup
                    | undefined,
                )
              }
              className="mt-2 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-normal text-slate-950 outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
            >
              <option value="">All positions</option>
              {POSITION_OPTIONS.map((position) => (
                <option key={position} value={position}>
                  {position === 'Unknown' ? 'Position unavailable' : position}
                </option>
              ))}
            </select>
          </label>
        </div>

        {hasFilters ? (
          <div className="mt-5 flex justify-end border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClearFilters}
              className="text-sm font-semibold text-cyan-700 hover:text-cyan-900"
            >
              Clear search and filters
            </button>
          </div>
        ) : null}
      </div>

      <div className="mt-8" aria-live="polite">
        {isLoading ? <LoadingState label="Loading NCAA players..." /> : null}
        {!isLoading && error ? (
          <div className="space-y-4">
            <ErrorState message={error} />
            <button
              type="button"
              onClick={onRetry}
              className="rounded-md bg-slate-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Retry player search
            </button>
          </div>
        ) : null}
        {!isLoading && !error && data ? (
          <>
            <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="font-semibold text-slate-950">
                  {total.toLocaleString()} {total === 1 ? 'player' : 'players'}
                </p>
                {total > 0 ? (
                  <p className="mt-1 text-sm text-slate-600">
                    Showing {resultStart.toLocaleString()}–
                    {resultEnd.toLocaleString()} · Page {currentPage} of {pageCount}
                  </p>
                ) : null}
              </div>
              <p className="text-xs text-slate-500">
                Method {data.methodology_version}
              </p>
            </div>

            {data.items.length === 0 ? (
              <EmptyState
                title="No players found"
                description="No NCAA player records match the selected season, name, and filters. Try adjusting or clearing them."
              />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {data.items.map((player) => (
                  <NcaaPlayerCard
                    key={player.athlete_id}
                    player={player}
                    returnTo={returnTo}
                  />
                ))}
              </div>
            )}

            <nav
              className="mt-8 flex items-center justify-between gap-4"
              aria-label="NCAA player pagination"
            >
              <button
                type="button"
                disabled={data.pagination.offset === 0}
                onClick={() =>
                  onPageChange(
                    Math.max(0, data.pagination.offset - data.pagination.limit),
                  )
                }
                className="rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={!data.pagination.has_more}
                onClick={() =>
                  onPageChange(data.pagination.offset + data.pagination.limit)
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
