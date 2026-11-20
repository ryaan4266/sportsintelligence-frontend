import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import { getNcaaRankings } from '../api/ncaa';
import { PageHeader } from '../components/PageHeader';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '../components/status/RequestStates';
import { useApiResource } from '../hooks/useApiResource';
import type {
  NcaaPositionGroup,
  NcaaRankingPlayer,
  NcaaRankingsResponse,
  NcaaSeason,
} from '../types/ncaa';
import { formatDecimal, formatStatValue } from '../utils/formatters';
import {
  formatImpactScore,
  getNcaaRankingControlsFromSearchParams,
  getNcaaRankingSearchParams,
  getNextRankingOffset,
  getPreviousRankingOffset,
  getRankingConferenceLabel,
  getRankingPositionLabel,
  getRankingTeamLabel,
  NCAA_RANKINGS_PAGE_SIZE,
  ncaaRankingControlsReducer,
  type NcaaRankingControlsAction,
  type NcaaRankingControlsState,
} from '../utils/ncaaRankings';
import { getNcaaPlayerProfilePath } from '../utils/ncaaPlayers';

const POSITION_OPTIONS: NcaaPositionGroup[] = [
  'Guard',
  'Forward',
  'Center',
  'Unknown',
];

export function Rankings() {
  const [searchParams, setSearchParams] = useSearchParams();
  const controls = useMemo(
    () => getNcaaRankingControlsFromSearchParams(searchParams),
    [searchParams],
  );
  const [conferenceDraft, setConferenceDraft] = useState(controls.conference);

  useEffect(() => {
    setConferenceDraft(controls.conference);
  }, [controls.conference]);

  function updateControls(action: NcaaRankingControlsAction) {
    setSearchParams(
      getNcaaRankingSearchParams(ncaaRankingControlsReducer(controls, action)),
    );
  }

  const { data, error, isLoading, retry } = useApiResource(
    (signal) =>
      getNcaaRankings({
        season: controls.season,
        limit: NCAA_RANKINGS_PAGE_SIZE,
        offset: controls.offset,
        eligibleOnly: true,
        hiddenGemsOnly: controls.hiddenGemsOnly,
        conference: controls.conference || undefined,
        position: controls.position,
        signal,
      }),
    [
      controls.season,
      controls.offset,
      controls.hiddenGemsOnly,
      controls.conference,
      controls.position,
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
    <RankingsView
      data={data}
      error={error}
      isLoading={isLoading}
      controls={controls}
      conferenceDraft={conferenceDraft}
      onSeasonChange={handleSeasonChange}
      onHiddenGemsChange={(hiddenGemsOnly) =>
        updateControls({ type: 'hiddenGemsChanged', hiddenGemsOnly })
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

interface RankingsViewProps {
  data: NcaaRankingsResponse | null;
  error: string | null;
  isLoading: boolean;
  controls: NcaaRankingControlsState;
  conferenceDraft: string;
  onSeasonChange: (season: NcaaSeason) => void;
  onHiddenGemsChange: (hiddenGemsOnly: boolean) => void;
  onConferenceDraftChange: (conference: string) => void;
  onConferenceSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onPositionChange: (position: NcaaPositionGroup | undefined) => void;
  onPageChange: (offset: number) => void;
  onClearFilters: () => void;
  onRetry: () => void;
}

export function RankingsView({
  data,
  error,
  isLoading,
  controls,
  conferenceDraft,
  onSeasonChange,
  onHiddenGemsChange,
  onConferenceDraftChange,
  onConferenceSubmit,
  onPositionChange,
  onPageChange,
  onClearFilters,
  onRetry,
}: RankingsViewProps) {
  const location = useLocation();
  const returnTo =
    location.pathname === '/rankings'
      ? `${location.pathname}${location.search}`
      : undefined;
  const conferenceSuggestions = useMemo(
    () =>
      Array.from(
        new Set(
          (data?.items ?? []).flatMap((player) =>
            player.affiliations
              .map(({ conference }) => conference)
              .filter((conference): conference is string => Boolean(conference)),
          ),
        ),
      ).sort(),
    [data],
  );
  const hasFilters = Boolean(
    controls.hiddenGemsOnly || controls.conference || controls.position,
  );
  const total = data?.pagination.total ?? 0;
  const resultStart = total > 0 ? (data?.pagination.offset ?? 0) + 1 : 0;
  const resultEnd = data
    ? Math.min(data.pagination.offset + data.items.length, total)
    : 0;
  const currentPage = data
    ? Math.floor(data.pagination.offset / data.pagination.limit) + 1
    : Math.floor(controls.offset / NCAA_RANKINGS_PAGE_SIZE) + 1;
  const pageCount = data
    ? Math.max(1, Math.ceil(total / data.pagination.limit))
    : 1;

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <PageHeader
        eyebrow="NCAA player discovery"
        title="Hidden Gem Rankings"
        description="Explore season-specific player impact using Athena’s transparent, stabilized box-score methodology. Rankings come directly from verified NCAA data."
      />

      <div className="mt-8 grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(18rem,0.6fr)]">
        <div className="rounded-xl border border-cyan-200 bg-cyan-50 p-5 text-sm leading-6 text-cyan-950">
          <p className="font-semibold">What the Impact Score represents</p>
          <p className="mt-1 text-cyan-900">
            A 0–100, position-aware blend of stabilized scoring, efficiency,
            playmaking, rebounding, defensive events, and ball security. Athena
            does not calculate or adjust these rankings in the browser.
          </p>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm leading-6 text-amber-950">
          <p className="font-semibold">Exposure context</p>
          <p className="mt-1 text-amber-900">
            AP ranking evidence describes team-level exposure. Its presence or
            absence does not establish whether an individual has received scouting
            attention.
          </p>
        </div>
      </div>

      {controls.season === 2027 ? (
        <div className="mt-5 rounded-lg border border-violet-200 bg-violet-50 px-4 py-3 text-sm text-violet-950">
          <span className="font-semibold">2027 rankings are provisional.</span>{' '}
          Scores and ordering can change as the current season sample grows.
        </div>
      ) : null}

      <div className="mt-8 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-[0.7fr_1fr_0.9fr_1fr]">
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

          <form onSubmit={onConferenceSubmit} className="text-sm font-semibold text-slate-700">
            <label htmlFor="conference-filter">Conference abbreviation</label>
            <div className="mt-2 flex gap-2">
              <input
                id="conference-filter"
                list="conference-suggestions"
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
            <datalist id="conference-suggestions">
              {conferenceSuggestions.map((conference) => (
                <option key={conference} value={conference} />
              ))}
            </datalist>
            {controls.conference ? (
              <span className="mt-2 block font-normal text-cyan-700">
                Filtering by {controls.conference}
              </span>
            ) : null}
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

          <div className="flex items-end justify-between gap-4">
            <label className="flex min-h-10 items-center gap-3 text-sm font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={controls.hiddenGemsOnly}
                onChange={(event) => onHiddenGemsChange(event.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-cyan-700 focus:ring-cyan-500"
              />
              Hidden Gems only
            </label>
            {hasFilters ? (
              <button
                type="button"
                onClick={onClearFilters}
                className="text-sm font-semibold text-cyan-700 hover:text-cyan-900"
              >
                Clear filters
              </button>
            ) : null}
          </div>
        </div>
      </div>

      <div className="mt-8" aria-live="polite">
        {isLoading ? <LoadingState label="Loading NCAA rankings..." /> : null}
        {!isLoading && error ? (
          <div className="space-y-4">
            <ErrorState message={error} />
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onRetry}
                className="rounded-md bg-slate-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Retry rankings
              </button>
              {hasFilters ? (
                <button
                  type="button"
                  onClick={onClearFilters}
                  className="rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
                >
                  Clear filters
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
        {!isLoading && !error && data ? (
          <>
            <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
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
                Method {data.metadata.methodology_version}
              </p>
            </div>

            {data.items.length === 0 ? (
              <EmptyState
                title="No ranked players found"
                description="No eligible players match the selected season and filters. Adjust or clear the filters to continue."
              />
            ) : (
              <RankingsResults players={data.items} returnTo={returnTo} />
            )}

            <nav
              className="mt-8 flex items-center justify-between gap-4"
              aria-label="NCAA rankings pagination"
            >
              <button
                type="button"
                disabled={data.pagination.offset === 0}
                onClick={() =>
                  onPageChange(getPreviousRankingOffset(data.pagination.offset))
                }
                className="rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={!data.pagination.has_more}
                onClick={() =>
                  onPageChange(getNextRankingOffset(data.pagination.offset))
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

function RankingsResults({
  players,
  returnTo,
}: {
  players: NcaaRankingPlayer[];
  returnTo?: string;
}) {
  return (
    <>
      <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm md:block">
        <table className="w-full border-collapse text-left">
          <thead className="bg-slate-950 text-xs uppercase tracking-wide text-slate-200">
            <tr>
              <th scope="col" className="px-4 py-3">Rank</th>
              <th scope="col" className="px-4 py-3">Player</th>
              <th scope="col" className="px-4 py-3">Position</th>
              <th scope="col" className="px-4 py-3 text-right">Impact</th>
              <th scope="col" className="px-4 py-3 text-right">Sample</th>
              <th scope="col" className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {players.map((player) => (
              <tr key={player.athlete_id} className="align-top">
                <td className="px-4 py-4 text-lg font-bold text-slate-950">
                  {player.rank === null ? '—' : `#${player.rank}`}
                </td>
                <td className="px-4 py-4">
                  <Link
                    to={getNcaaPlayerProfilePath(
                      player.athlete_id,
                      player.season as NcaaSeason,
                      returnTo,
                    )}
                    className="font-semibold text-slate-950 hover:text-cyan-700"
                  >
                    {player.display_name}
                  </Link>
                  <p className="mt-1 text-sm text-slate-600">
                    {getRankingTeamLabel(player)}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {getRankingConferenceLabel(player)}
                  </p>
                </td>
                <td className="px-4 py-4 text-sm text-slate-700">
                  {getRankingPositionLabel(player)}
                </td>
                <td className="px-4 py-4 text-right">
                  <span className="text-2xl font-bold tabular-nums text-cyan-700">
                    {formatImpactScore(player.impact_score)}
                  </span>
                  <span className="block text-xs text-slate-500">out of 100</span>
                </td>
                <td className="px-4 py-4 text-right text-sm text-slate-700">
                  <span className="block">{formatStatValue(player.games)} games</span>
                  <span className="mt-1 block">
                    {formatMinutes(player.minutes)} minutes
                  </span>
                </td>
                <td className="px-4 py-4">
                  <RankingBadges player={player} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid gap-4 md:hidden">
        {players.map((player) => (
          <article
            key={player.athlete_id}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-bold text-cyan-700">
                  {player.rank === null ? 'Unranked' : `Rank #${player.rank}`}
                </p>
                <h2 className="mt-1 text-lg font-semibold text-slate-950">
                  <Link
                    to={getNcaaPlayerProfilePath(
                      player.athlete_id,
                      player.season as NcaaSeason,
                      returnTo,
                    )}
                    className="hover:text-cyan-700"
                  >
                    {player.display_name}
                  </Link>
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  {getRankingTeamLabel(player)} · {getRankingConferenceLabel(player)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold tabular-nums text-cyan-700">
                  {formatImpactScore(player.impact_score)}
                </p>
                <p className="text-xs text-slate-500">Impact / 100</p>
              </div>
            </div>
            <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-slate-100 pt-4 text-sm">
              <div>
                <dt className="text-xs text-slate-500">Position</dt>
                <dd className="mt-1 font-medium text-slate-800">
                  {getRankingPositionLabel(player)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Games</dt>
                <dd className="mt-1 font-medium text-slate-800">
                  {formatStatValue(player.games)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Minutes</dt>
                <dd className="mt-1 font-medium text-slate-800">
                  {formatMinutes(player.minutes)}
                </dd>
              </div>
            </dl>
            <div className="mt-4">
              <RankingBadges player={player} />
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

function RankingBadges({ player }: { player: NcaaRankingPlayer }) {
  return (
    <div className="flex flex-wrap gap-2">
      {player.hidden_gem?.qualifies ? (
        <span className="rounded-full bg-cyan-100 px-2.5 py-1 text-xs font-semibold text-cyan-900">
          Hidden Gem
        </span>
      ) : null}
      {player.season_status === 'provisional' ? (
        <span className="rounded-full bg-violet-100 px-2.5 py-1 text-xs font-semibold text-violet-900">
          Provisional
        </span>
      ) : null}
    </div>
  );
}

function formatMinutes(minutes: number | null): string {
  return minutes === null ? '—' : formatDecimal(minutes, 0);
}
