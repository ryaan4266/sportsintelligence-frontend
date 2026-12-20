import { Link } from 'react-router';
import { PageHeader } from '../components/PageHeader';
import { WatchlistButton } from '../components/WatchlistButton';
import { BreakoutDates } from '../components/analytics/BreakoutDates';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '../components/status/RequestStates';
import { useWatchlist } from '../contexts/WatchlistContext';
import type { NcaaSeason } from '../types/ncaa';
import type { NcaaWatchlistEntry } from '../types/watchlist';
import {
  formatBreakoutScore,
  getBreakoutConfidenceLabel,
  getBreakoutEligibilityLabel,
} from '../utils/ncaaBreakouts';
import { getNcaaPlayerProfilePath } from '../utils/ncaaPlayers';

export function Watchlist() {
  const watchlist = useWatchlist();
  return (
    <WatchlistView
      entries={watchlist.entries}
      season={watchlist.season}
      isLoading={watchlist.isLoading}
      error={watchlist.error}
      breakoutUnavailable={watchlist.breakoutUnavailable}
      onSeasonChange={(season) => void watchlist.refresh(season)}
      onRetry={() => void watchlist.refresh()}
    />
  );
}

interface WatchlistViewProps {
  entries: NcaaWatchlistEntry[];
  season: NcaaSeason;
  isLoading: boolean;
  error: string | null;
  breakoutUnavailable: boolean;
  onSeasonChange: (season: NcaaSeason) => void;
  onRetry: () => void;
}

export function WatchlistView({
  entries,
  season,
  isLoading,
  error,
  breakoutUnavailable,
  onSeasonChange,
  onRetry,
}: WatchlistViewProps) {
  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <PageHeader
        eyebrow="Private scouting workspace"
        title="My Watchlist"
        description="Saved NCAA athletes stay with your Athena account. Breakout summaries reflect the evaluation cutoff shown on each card."
      />

      <div className="mt-8 flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-end sm:justify-between">
        <label className="text-sm font-semibold text-slate-700">
          Scouting season
          <select
            value={season}
            disabled={isLoading}
            onChange={(event) =>
              onSeasonChange(Number(event.target.value) as NcaaSeason)
            }
            className="mt-2 block min-w-56 rounded-md border border-slate-300 bg-white px-3 py-2 font-normal text-slate-950"
          >
            <option value={2027}>2026–27 (current)</option>
            <option value={2026}>2025–26</option>
          </select>
        </label>
        <p className="max-w-2xl text-sm leading-6 text-slate-600">
          Changing seasons updates team and Breakout evidence without changing which
          canonical athletes you saved.
        </p>
      </div>

      {breakoutUnavailable ? (
        <p className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Saved players are available, but Breakout summaries are temporarily
          unavailable. No saves were lost.
        </p>
      ) : null}

      <div className="mt-8" aria-live="polite">
        {isLoading ? <LoadingState label="Loading your saved NCAA players…" /> : null}
        {!isLoading && error ? (
          <div className="space-y-4">
            <ErrorState message={error} />
            <button
              type="button"
              onClick={onRetry}
              className="rounded-md bg-slate-950 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Retry watchlist
            </button>
          </div>
        ) : null}
        {!isLoading && !error && entries.length === 0 ? (
          <EmptyState
            title="No saved players"
            description="Browse Breakout Discovery or an NCAA player profile to save a real athlete."
          />
        ) : null}
        {!isLoading && !error && entries.length > 0 ? (
          <div className="grid gap-5 lg:grid-cols-2">
            {entries.map((entry) => (
              <WatchlistCard key={entry.athlete_id} entry={entry} />
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}

function WatchlistCard({ entry }: { entry: NcaaWatchlistEntry }) {
  const breakout = entry.breakout_summary;
  const profilePath = getNcaaPlayerProfilePath(
    entry.athlete_id,
    entry.season,
    '/watchlist',
  );
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-xl font-bold text-slate-950">{entry.display_name}</h2>
          <p className="mt-1 text-sm text-slate-600">
            {entry.teams.length > 0
              ? entry.teams.map(({ team_name }) => team_name).join(' / ')
              : 'Team unavailable'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Saved {formatDate(entry.saved_at)}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-3xl font-bold text-slate-950">
            {formatBreakoutScore(breakout?.score ?? null)}
          </p>
          <p className="text-xs text-slate-500">Breakout Score</p>
        </div>
      </div>

      {breakout ? (
        <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold">
          <span className="rounded-full bg-violet-100 px-2.5 py-1 text-violet-900">
            {getBreakoutEligibilityLabel(breakout.eligibility_class)}
          </span>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-700">
            {getBreakoutConfidenceLabel(breakout.confidence?.level)} confidence
          </span>
          {breakout.rank ? (
            <span className="rounded-full bg-cyan-100 px-2.5 py-1 text-cyan-900">
              Rank #{breakout.rank}
            </span>
          ) : null}
        </div>
      ) : (
        <p className="mt-4 text-sm text-slate-600">
          Breakout evidence is unavailable or insufficient for this season. The
          player remains fully saved.
        </p>
      )}

      {breakout ? (
        <div className="mt-3 text-xs text-slate-600">
          <BreakoutDates
            evaluationCutoff={breakout.evaluation_cutoff}
            isDemoSnapshot={breakout.is_demo_snapshot}
          />
        </div>
      ) : null}

      <div className="mt-5 flex flex-wrap gap-2">
        <Link
          to={profilePath}
          className="rounded-md bg-slate-950 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-800"
        >
          Open profile
        </Link>
        <WatchlistButton
          athleteId={entry.athlete_id}
          athleteName={entry.display_name}
          returnTo="/watchlist"
        />
      </div>
    </article>
  );
}

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? 'date unavailable' : date.toLocaleDateString();
}
