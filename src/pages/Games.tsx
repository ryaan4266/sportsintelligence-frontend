import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { getGameCentre } from '../api/sports';
import { PageHeader } from '../components/PageHeader';
import { GameCard } from '../components/cards/GameCard';
import { EmptyState, ErrorState, LoadingState } from '../components/status/RequestStates';
import { useApiResource } from '../hooks/useApiResource';
import {
  dateInToronto,
  formatFreshness,
  groupGames,
  isIsoDate,
  relativeDateLabel,
  shiftIsoDate,
  TORONTO_TIMEZONE,
  type GameState,
} from '../utils/gameCentre';

const PAGE_SIZE = 12;
const SECTION_ORDER: GameState[] = ['live', 'scheduled', 'final', 'postponed'];
const SECTION_LABELS: Record<GameState, string> = {
  live: 'Live now', scheduled: 'Scheduled', final: 'Final', postponed: 'Postponed',
};

export function Games() {
  const [searchParams, setSearchParams] = useSearchParams();
  const today = dateInToronto();
  const requestedDate = searchParams.get('date');
  const selectedDate = isIsoDate(requestedDate) ? requestedDate : today;
  const requestedOffset = Number(searchParams.get('offset') ?? 0);
  const offset = Number.isSafeInteger(requestedOffset) && requestedOffset >= 0 ? requestedOffset : 0;
  const [refreshTick, setRefreshTick] = useState(0);
  const { data, error, isLoading } = useApiResource(
    () => getGameCentre({ date: selectedDate, timezone: TORONTO_TIMEZONE, limit: PAGE_SIZE, offset }),
    [selectedDate, offset, refreshTick],
  );

  useEffect(() => {
    const seconds = Math.max(60, data?.refresh_interval_seconds ?? 90);
    const timer = window.setInterval(() => setRefreshTick((value) => value + 1), seconds * 1000);
    return () => window.clearInterval(timer);
  }, [data?.refresh_interval_seconds]);

  const grouped = useMemo(() => groupGames(data?.items ?? []), [data?.items]);
  const lastPageOffset = data ? Math.max(0, Math.floor((data.total - 1) / PAGE_SIZE) * PAGE_SIZE) : 0;

  function selectDate(value: string) { setSearchParams({ date: value }); }
  function selectOffset(nextOffset: number) {
    const params: Record<string, string> = { date: selectedDate };
    if (nextOffset > 0) params.offset = String(nextOffset);
    setSearchParams(params);
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <PageHeader eyebrow="Real NBA schedule & scores" title="Game Centre" description={`${relativeDateLabel(selectedDate, today)} · ${data?.season_label ?? '2026-27'} season · Times shown in Toronto`} />

      <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => selectDate(shiftIsoDate(selectedDate, -1))} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50" aria-label="Previous day">←</button>
            {([['Yesterday', shiftIsoDate(today, -1)], ['Today', today], ['Tomorrow', shiftIsoDate(today, 1)]] as const).map(([label, value]) => (
              <button key={label} type="button" onClick={() => selectDate(value)} className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${selectedDate === value ? 'bg-slate-950 text-white' : 'border border-slate-300 text-slate-700 hover:bg-slate-50'}`}>{label}</button>
            ))}
            <button type="button" onClick={() => selectDate(shiftIsoDate(selectedDate, 1))} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50" aria-label="Next day">→</button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="game-date" className="text-sm font-medium text-slate-600">Choose date</label>
            <input id="game-date" type="date" value={selectedDate} onChange={(event) => selectDate(event.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800" />
            <button type="button" onClick={() => setRefreshTick((value) => value + 1)} className="rounded-lg bg-cyan-700 px-3 py-2 text-sm font-semibold text-white hover:bg-cyan-800">Refresh</button>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
          <span>{formatFreshness(data?.refreshed_at ?? null)}</span>
          <span>Automatic refresh every {data?.refresh_interval_seconds ?? 90} seconds</span>
        </div>
      </div>

      {data?.warning ? <div className={`mt-5 rounded-xl border p-4 text-sm ${data.is_stale ? 'border-amber-200 bg-amber-50 text-amber-900' : 'border-cyan-200 bg-cyan-50 text-cyan-900'}`} role="status"><span className="font-semibold">{data.is_stale ? 'Data may be stale. ' : ''}</span>{data.warning}</div> : null}

      <div className="mt-8">
        {isLoading ? <LoadingState label="Loading real game data..." /> : null}
        {error ? <ErrorState message={error} /> : null}
        {!isLoading && !error && data?.total === 0 ? <EmptyState title={`No NBA games on ${relativeDateLabel(selectedDate, today).toLowerCase()}`} description="The provider returned no games for this Toronto calendar date. Try the previous or next day." /> : null}
        {!isLoading && !error && data && data.total > 0 ? (
          <div className="space-y-10">
            {SECTION_ORDER.map((state) => grouped[state].length > 0 ? (
              <section key={state} aria-labelledby={`games-${state}`}>
                <div className="mb-4 flex items-center gap-3"><h2 id={`games-${state}`} className="text-lg font-bold text-slate-950">{SECTION_LABELS[state]}</h2><span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-600">{grouped[state].length}</span></div>
                <div className="grid gap-4 lg:grid-cols-2">{grouped[state].map((game) => <GameCard key={game.provider_external_id ?? game.id} game={game} selectedDate={selectedDate} />)}</div>
              </section>
            ) : null)}
            {data.total > PAGE_SIZE ? (
              <nav className="flex items-center justify-between border-t border-slate-200 pt-6" aria-label="Game pages">
                <button type="button" disabled={offset === 0} onClick={() => selectOffset(Math.max(0, offset - PAGE_SIZE))} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-40">Previous</button>
                <span className="text-sm text-slate-600">Showing {offset + 1}–{Math.min(offset + PAGE_SIZE, data.total)} of {data.total}</span>
                <button type="button" disabled={offset >= lastPageOffset} onClick={() => selectOffset(Math.min(lastPageOffset, offset + PAGE_SIZE))} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-40">Next</button>
              </nav>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
