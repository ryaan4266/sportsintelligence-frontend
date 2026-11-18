import { Link } from 'react-router';
import type { GameCentreGame } from '../../types/sports';
import {
  formatFreshness,
  formatTipoff,
  gameDetailPath,
  gameSituation,
  gameState,
} from '../../utils/gameCentre';
import { formatScore } from '../../utils/formatters';

interface GameCardProps {
  game: GameCentreGame;
  selectedDate: string;
}

export function GameCard({ game, selectedDate }: GameCardProps) {
  const state = gameState(game);
  const statusStyles =
    state === 'live'
      ? 'bg-red-50 text-red-700 ring-red-200'
      : state === 'final'
        ? 'bg-slate-100 text-slate-700 ring-slate-200'
        : state === 'postponed'
          ? 'bg-amber-50 text-amber-800 ring-amber-200'
          : 'bg-cyan-50 text-cyan-800 ring-cyan-200';

  return (
    <Link
      to={gameDetailPath(game, selectedDate)}
      className="group rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-cyan-300 hover:shadow-lg"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-cyan-700">
            {formatTipoff(game.game_date)}
          </p>
          <h2 className="mt-2 text-xl font-semibold text-slate-950">
            {game.away_team.abbreviation} at {game.home_team.abbreviation}
          </h2>
        </div>
        <span className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ring-1 ${statusStyles}`}>
          {state === 'live' ? <span className="mr-1.5 inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-red-600" /> : null}
          {gameSituation(game)}
        </span>
      </div>

      <div className="mt-5 grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 text-sm">
        <span className="font-medium text-slate-700">
          {game.away_team.city} {game.away_team.name}
        </span>
        <span className="font-semibold text-slate-950">
          {formatScore(game.away_score)}
        </span>
        <span className="font-medium text-slate-700">
          {game.home_team.city} {game.home_team.name}
        </span>
        <span className="font-semibold text-slate-950">
          {formatScore(game.home_score)}
        </span>
      </div>
      <p className="mt-5 border-t border-slate-100 pt-3 text-xs text-slate-500">
        {formatFreshness(game.last_refreshed_at)} · {game.data_source === 'database' ? 'Stored data' : 'BALLDONTLIE'}
      </p>
    </Link>
  );
}
