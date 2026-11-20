import { Link } from 'react-router';
import type { NcaaPlayerDiscovery } from '../../types/ncaa';
import { formatImpactScore } from '../../utils/ncaaRankings';
import {
  getNcaaPlayerProfilePath,
  getPlayerConferenceNames,
  getPlayerPositionLabel,
  getPlayerTeamNames,
} from '../../utils/ncaaPlayers';

interface NcaaPlayerCardProps {
  player: NcaaPlayerDiscovery;
  returnTo?: string;
}

export function NcaaPlayerCard({ player, returnTo }: NcaaPlayerCardProps) {
  return (
    <Link
      to={getNcaaPlayerProfilePath(
        player.athlete_id,
        player.season as 2026 | 2027,
        returnTo,
      )}
      className="group rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-cyan-300 hover:shadow-md focus-visible:border-cyan-500"
      aria-label={`View ${player.display_name}'s ${player.season} profile`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-cyan-700">
            {getPlayerPositionLabel(player)}
          </p>
          <h2 className="mt-2 text-xl font-semibold text-slate-950 group-hover:text-cyan-800">
            {player.display_name}
          </h2>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-2xl font-bold tabular-nums text-cyan-700">
            {formatImpactScore(player.impact_score)}
          </p>
          <p className="text-xs text-slate-500">Impact / 100</p>
        </div>
      </div>

      <p className="mt-4 text-sm font-medium text-slate-700">
        {getPlayerTeamNames(player)}
      </p>
      <p className="mt-1 text-sm text-slate-500">
        {getPlayerConferenceNames(player)}
      </p>

      <div className="mt-5 flex flex-wrap gap-2">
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
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
            player.eligible
              ? 'bg-emerald-100 text-emerald-900'
              : 'bg-slate-100 text-slate-700'
          }`}
        >
          {player.eligible ? 'Impact eligible' : 'Not Impact eligible'}
        </span>
        {!player.has_statistics ? (
          <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-900">
            Roster only
          </span>
        ) : null}
      </div>
    </Link>
  );
}
