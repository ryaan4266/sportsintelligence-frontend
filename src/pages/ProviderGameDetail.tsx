import { Link, Navigate, useParams, useSearchParams } from 'react-router';
import { getProviderGame } from '../api/sports';
import { PageHeader } from '../components/PageHeader';
import { ErrorState, LoadingState } from '../components/status/RequestStates';
import { useApiResource } from '../hooks/useApiResource';
import { dateInToronto, formatFreshness, formatTipoff, gameSituation, isIsoDate, TORONTO_TIMEZONE } from '../utils/gameCentre';
import { formatScore } from '../utils/formatters';

export function ProviderGameDetail() {
  const { providerGameId } = useParams();
  const [searchParams] = useSearchParams();
  const requestedDate = searchParams.get('date');
  const selectedDate = isIsoDate(requestedDate) ? requestedDate : dateInToronto();
  const validId = Boolean(providerGameId);
  const { data: game, error, isLoading } = useApiResource(
    () => validId ? getProviderGame(providerGameId!, selectedDate, TORONTO_TIMEZONE) : Promise.reject(new Error('Invalid provider game id.')),
    [providerGameId, selectedDate, validId],
  );
  if (!validId) return <Navigate to="/games" replace />;

  return (
    <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      {isLoading ? <LoadingState label="Loading real game details..." /> : null}
      {error ? <ErrorState message={error} /> : null}
      {!isLoading && !error && game ? (
        <div>
          <PageHeader eyebrow={gameSituation(game)} title={`${game.away_team.abbreviation} at ${game.home_team.abbreviation}`} description={`${formatTipoff(game.game_date)} · ${formatFreshness(game.last_refreshed_at)}`} actions={<Link to={`/games?date=${selectedDate}`} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100">Back to Game Centre</Link>} />
          <div className="mt-10 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="bg-slate-950 px-5 py-3 text-center text-sm font-semibold text-white">{gameSituation(game)}</div>
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 p-6 sm:p-10">
              <TeamScore city={game.away_team.city} name={game.away_team.name} abbreviation={game.away_team.abbreviation} score={game.away_score} />
              <span className="text-sm font-semibold text-slate-400">AT</span>
              <TeamScore city={game.home_team.city} name={game.home_team.name} abbreviation={game.home_team.abbreviation} score={game.home_score} align="right" />
            </div>
          </div>
          <div className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-6"><h2 className="text-lg font-bold text-amber-950">Player box score unavailable</h2><p className="mt-2 text-sm leading-6 text-amber-900">{game.player_statistics_note}</p></div>
          {game.id ? <div className="mt-6 rounded-xl border border-violet-200 bg-violet-50 p-5 text-sm text-violet-950"><span className="font-semibold">Want to explore a scenario?</span> The separate simulation lab uses fictional events and is not a live feed. <Link to={`/games/${game.id}/live`} className="font-semibold underline">Open labeled simulation</Link></div> : null}
        </div>
      ) : null}
    </section>
  );
}

function TeamScore({ city, name, abbreviation, score, align = 'left' }: { city: string; name: string; abbreviation: string; score: number | null; align?: 'left' | 'right' }) {
  return <div className={align === 'right' ? 'text-right' : 'text-left'}><p className="text-xs font-bold uppercase tracking-widest text-cyan-700">{abbreviation}</p><h2 className="mt-1 text-lg font-bold text-slate-950 sm:text-2xl">{city} {name}</h2><p className="mt-4 text-4xl font-black tabular-nums text-slate-950 sm:text-5xl">{formatScore(score)}</p></div>;
}
