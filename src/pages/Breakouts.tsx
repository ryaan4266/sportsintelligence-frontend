import { useMemo } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import { getNcaaBreakouts } from '../api/ncaa';
import { PageHeader } from '../components/PageHeader';
import { WatchlistButton } from '../components/WatchlistButton';
import { BreakoutDates } from '../components/analytics/BreakoutDates';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '../components/status/RequestStates';
import { useApiResource } from '../hooks/useApiResource';
import type {
  NcaaBreakoutConfidenceLevel,
  NcaaBreakoutLeaderboardResponse,
  NcaaBreakoutPlayer,
  NcaaSeason,
} from '../types/ncaa';
import {
  formatBreakoutComponent,
  formatBreakoutScore,
  getBreakoutConfidenceLabel,
  getBreakoutEligibilityLabel,
  getBreakoutReasonLabel,
  getBreakoutTeamLabel,
  getBreakoutTierLabel,
  getNcaaBreakoutControlsFromSearchParams,
  getNcaaBreakoutSearchParams,
  NCAA_BREAKOUT_PAGE_SIZE,
  ncaaBreakoutControlsReducer,
  type NcaaBreakoutControlsAction,
  type NcaaBreakoutControlsState,
} from '../utils/ncaaBreakouts';
import { getNcaaPlayerProfilePath } from '../utils/ncaaPlayers';

export function Breakouts() {
  const [searchParams, setSearchParams] = useSearchParams();
  const controls = useMemo(
    () => getNcaaBreakoutControlsFromSearchParams(searchParams),
    [searchParams],
  );

  function updateControls(action: NcaaBreakoutControlsAction) {
    setSearchParams(
      getNcaaBreakoutSearchParams(ncaaBreakoutControlsReducer(controls, action)),
    );
  }

  const { data, error, isLoading, retry } = useApiResource(
    (signal) =>
      getNcaaBreakouts({
        season: controls.season,
        teamId: controls.teamId,
        eligibilityClass: controls.eligibilityClass,
        confidence: controls.confidence,
        limit: NCAA_BREAKOUT_PAGE_SIZE,
        offset: controls.offset,
        signal,
      }),
    [
      controls.season,
      controls.teamId,
      controls.eligibilityClass,
      controls.confidence,
      controls.offset,
    ],
  );

  return (
    <BreakoutsView
      data={data}
      error={error}
      isLoading={isLoading}
      controls={controls}
      onSeasonChange={(season) => updateControls({ type: 'seasonChanged', season })}
      onTeamChange={(teamId) => updateControls({ type: 'teamChanged', teamId })}
      onEligibilityChange={(eligibilityClass) =>
        updateControls({ type: 'eligibilityChanged', eligibilityClass })
      }
      onConfidenceChange={(confidence) =>
        updateControls({ type: 'confidenceChanged', confidence })
      }
      onPageChange={(offset) => updateControls({ type: 'pageChanged', offset })}
      onClearFilters={() => updateControls({ type: 'filtersCleared' })}
      onRetry={retry}
    />
  );
}

interface BreakoutsViewProps {
  data: NcaaBreakoutLeaderboardResponse | null;
  error: string | null;
  isLoading: boolean;
  controls: NcaaBreakoutControlsState;
  onSeasonChange: (season: NcaaSeason) => void;
  onTeamChange: (teamId: number | undefined) => void;
  onEligibilityChange: (
    eligibilityClass: NcaaBreakoutControlsState['eligibilityClass'],
  ) => void;
  onConfidenceChange: (confidence: NcaaBreakoutConfidenceLevel | undefined) => void;
  onPageChange: (offset: number) => void;
  onClearFilters: () => void;
  onRetry: () => void;
}

export function BreakoutsView({
  data,
  error,
  isLoading,
  controls,
  onSeasonChange,
  onTeamChange,
  onEligibilityChange,
  onConfidenceChange,
  onPageChange,
  onClearFilters,
  onRetry,
}: BreakoutsViewProps) {
  const location = useLocation();
  const returnTo =
    location.pathname === '/breakouts'
      ? `${location.pathname}${location.search}`
      : undefined;
  const hasFilters = Boolean(
    controls.teamId || controls.eligibilityClass !== 'all' || controls.confidence,
  );
  const total = data?.pagination.total ?? 0;
  const resultStart = total > 0 ? (data?.pagination.offset ?? 0) + 1 : 0;
  const resultEnd = data
    ? Math.min(data.pagination.offset + data.items.length, total)
    : 0;
  const currentPage = data
    ? Math.floor(data.pagination.offset / data.pagination.limit) + 1
    : Math.floor(controls.offset / NCAA_BREAKOUT_PAGE_SIZE) + 1;
  const pageCount = data
    ? Math.max(1, Math.ceil(total / data.pagination.limit))
    : 1;
  const emptyDemoCohort =
    data?.metadata.is_demo_snapshot && data.metadata.cohort.scored_athletes === 0;

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <PageHeader
        eyebrow="NCAA scouting discovery"
        title="Breakout Discovery"
        description="Find players showing credible improvement over their own baseline, then inspect the evidence before making a scouting decision."
      />

      <div className="mt-8 grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-cyan-200 bg-cyan-50 p-5 text-sm leading-6 text-cyan-950">
          <p className="font-semibold">How to read the Breakout Score</p>
          <p className="mt-1 text-cyan-900">
            This is a cohort-relative 0–100 rank for one season and cutoff—not a
            probability of future success. Improvement, current quality, and gated
            opportunity are calculated by the backend before filters are applied.
          </p>
        </div>
        <div className="rounded-xl border border-violet-200 bg-violet-50 p-5 text-sm leading-6 text-violet-950">
          <p className="font-semibold">Research status</p>
          <p className="mt-1 text-violet-900">
            Athena Breakout v0.1 is a frozen research method. Historical evidence is
            exploratory and is not independent validation.
          </p>
        </div>
      </div>

      <div className="mt-8 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <label className="text-sm font-semibold text-slate-700">
            Season
            <select
              value={controls.season}
              onChange={(event) =>
                onSeasonChange(Number(event.target.value) as NcaaSeason)
              }
              className="mt-2 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-normal text-slate-950 outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
            >
              <option value={2027}>2026–27 (current)</option>
              <option value={2026}>2025–26</option>
            </select>
          </label>

          <label className="text-sm font-semibold text-slate-700">
            Recent team
            <select
              value={controls.teamId ?? ''}
              onChange={(event) =>
                onTeamChange(
                  event.target.value ? Number(event.target.value) : undefined,
                )
              }
              className="mt-2 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-normal text-slate-950 outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
            >
              <option value="">All teams</option>
              {(data?.metadata.team_options ?? []).map((team) => (
                <option key={team.team_id} value={team.team_id}>
                  {team.team_name}
                </option>
              ))}
              {controls.teamId &&
              !data?.metadata.team_options.some(
                ({ team_id }) => team_id === controls.teamId,
              ) ? (
                <option value={controls.teamId}>Team {controls.teamId}</option>
              ) : null}
            </select>
          </label>

          <label className="text-sm font-semibold text-slate-700">
            Review class
            <select
              value={controls.eligibilityClass}
              onChange={(event) =>
                onEligibilityChange(
                  event.target.value as NcaaBreakoutControlsState['eligibilityClass'],
                )
              }
              className="mt-2 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-normal text-slate-950 outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
            >
              <option value="all">All scored players</option>
              <option value="priority">Priority review only</option>
              <option value="provisional">Provisional only</option>
            </select>
          </label>

          <label className="text-sm font-semibold text-slate-700">
            Confidence
            <select
              value={controls.confidence ?? ''}
              onChange={(event) =>
                onConfidenceChange(
                  (event.target.value || undefined) as
                    | NcaaBreakoutConfidenceLevel
                    | undefined,
                )
              }
              className="mt-2 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-normal text-slate-950 outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
            >
              <option value="">All confidence levels</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </label>
        </div>
        {hasFilters ? (
          <button
            type="button"
            onClick={onClearFilters}
            className="mt-4 text-sm font-semibold text-cyan-700 hover:text-cyan-900"
          >
            Clear breakout filters
          </button>
        ) : null}
      </div>

      <div className="mt-8" aria-live="polite">
        {isLoading ? (
          <LoadingState label="Loading the scored breakout cohort… The first request can take a few seconds." />
        ) : null}
        {!isLoading && error ? (
          <div className="space-y-4">
            <ErrorState message={error} />
            <button
              type="button"
              onClick={onRetry}
              className="rounded-md bg-slate-950 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Retry discovery
            </button>
          </div>
        ) : null}
        {!isLoading && !error && data ? (
          <div className="flex flex-col gap-2 text-sm text-slate-600 sm:flex-row sm:flex-wrap sm:items-baseline sm:justify-between">
            {data.items.length > 0 ? (
              <p>Showing {resultStart}–{resultEnd} of {total} scored athletes</p>
            ) : null}
            <BreakoutDates
              evaluationCutoff={data.metadata.evaluation_cutoff}
              latestSourceGameAt={data.metadata.latest_source_game_at}
              isDemoSnapshot={data.metadata.is_demo_snapshot}
            />
          </div>
        ) : null}
        {!isLoading && !error && data?.items.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title={
                emptyDemoCohort
                  ? 'No scored candidates in this snapshot'
                  : 'No breakout candidates match these filters'
              }
              description={
                emptyDemoCohort
                  ? 'The stored game evidence did not yield an eligible score for this season at the evaluation cutoff.'
                  : 'Try another season, team, review class, or confidence level. The backend only returns athletes with a scored eligible result.'
              }
            />
          </div>
        ) : null}
        {!isLoading && !error && data && data.items.length > 0 ? (
          <>
            <div className="mt-4 grid gap-5 lg:grid-cols-2">
              {data.items.map((player) => (
                <BreakoutPlayerCard
                  key={player.athlete_id}
                  player={player}
                  returnTo={returnTo}
                />
              ))}
            </div>
            <div className="mt-8 flex items-center justify-between gap-4">
              <button
                type="button"
                disabled={data.pagination.offset === 0}
                onClick={() =>
                  onPageChange(
                    Math.max(0, data.pagination.offset - data.pagination.limit),
                  )
                }
                className="rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-sm text-slate-600">
                Page {currentPage} of {pageCount}
              </span>
              <button
                type="button"
                disabled={!data.pagination.has_more}
                onClick={() =>
                  onPageChange(data.pagination.offset + data.pagination.limit)
                }
                className="rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </>
        ) : null}
      </div>
    </section>
  );
}

function BreakoutPlayerCard({
  player,
  returnTo,
}: {
  player: NcaaBreakoutPlayer;
  returnTo: string | undefined;
}) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-cyan-700">
            {player.rank === null ? 'Unranked' : `Breakout rank #${player.rank}`}
          </p>
          <h2 className="mt-1 text-xl font-bold text-slate-950">
            {player.display_name}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {getBreakoutTeamLabel(player)} · {seasonLabel(player.season)}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-3xl font-bold text-slate-950">
            {formatBreakoutScore(player.score)}
          </p>
          <p className="text-xs text-slate-500">Breakout Score</p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold">
        <span className="rounded-full bg-cyan-100 px-2.5 py-1 text-cyan-900">
          {getBreakoutTierLabel(player.tier)}
        </span>
        <span className="rounded-full bg-violet-100 px-2.5 py-1 text-violet-900">
          {getBreakoutEligibilityLabel(player.eligibility_class)}
        </span>
        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-700">
          {getBreakoutConfidenceLabel(player.confidence?.level)} confidence
        </span>
      </div>

      <dl className="mt-5 grid grid-cols-3 gap-3 text-sm">
        <div>
          <dt className="text-slate-500">Improvement</dt>
          <dd className="mt-1 font-semibold text-slate-950">
            {formatBreakoutComponent(player.improvement)}
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">Current quality</dt>
          <dd className="mt-1 font-semibold text-slate-950">
            {formatBreakoutComponent(player.current_quality)}
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">Opportunity</dt>
          <dd className="mt-1 font-semibold text-slate-950">
            {formatBreakoutComponent(player.opportunity)}
          </dd>
        </div>
      </dl>

      <p className="mt-5 min-h-12 text-sm leading-6 text-slate-600">
        {getBreakoutReasonLabel(player.primary_reason) ??
          'Open the player profile to review the recent and baseline evidence.'}
      </p>

      <div className="mt-5 flex flex-wrap gap-2">
        <Link
          to={getNcaaPlayerProfilePath(
            player.athlete_id,
            player.season as NcaaSeason,
            returnTo,
          )}
          className="rounded-md bg-slate-950 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-800"
        >
          Review player
        </Link>
        <WatchlistButton
          athleteId={player.athlete_id}
          athleteName={player.display_name}
          returnTo={returnTo}
        />
      </div>
    </article>
  );
}

function seasonLabel(season: number): string {
  return season === 2027 ? '2026–27' : '2025–26';
}
