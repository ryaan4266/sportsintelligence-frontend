import { Link, Navigate, useParams } from 'react-router';
import { getPlayer, getPlayerAnalytics } from '../api/sports';
import { AnalyticsGrid } from '../components/analytics/AnalyticsGrid';
import { PlayerTrendChart } from '../components/analytics/PlayerTrendChart';
import { StatCard } from '../components/analytics/StatCard';
import { PageHeader } from '../components/PageHeader';
import { StatBlock } from '../components/StatBlock';
import { EmptyState, ErrorState, LoadingState } from '../components/status/RequestStates';
import { useApiResource } from '../hooks/useApiResource';
import { formatDecimal } from '../utils/formatters';
import {
  getPlayerActivityLabel,
  getPlayerProfilePresentation,
  getPlayerTeamLabel,
} from '../utils/playerPresentation';

export function PlayerDetail() {
  const { playerId } = useParams();
  const parsedPlayerId = Number(playerId);
  const hasValidPlayerId = Number.isInteger(parsedPlayerId);

  const {
    data: player,
    error,
    isLoading,
  } = useApiResource(
    () =>
      hasValidPlayerId
        ? getPlayer(parsedPlayerId)
        : Promise.reject(new Error('Invalid player id.')),
    [hasValidPlayerId, parsedPlayerId],
  );
  const {
    data: analytics,
    error: analyticsError,
    isLoading: isAnalyticsLoading,
  } = useApiResource(
    () =>
      hasValidPlayerId
        ? getPlayerAnalytics(parsedPlayerId)
        : Promise.reject(new Error('Invalid player id.')),
    [hasValidPlayerId, parsedPlayerId],
  );

  if (!hasValidPlayerId) {
    return <Navigate to="/players" replace />;
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
      {isLoading ? <LoadingState label="Loading player profile..." /> : null}
      {error ? <ErrorState message={error} /> : null}
      {!isLoading && !error && player ? (
        <div>
          <PageHeader
            eyebrow={getPlayerProfilePresentation(player).eyebrow}
            title={`${player.first_name} ${player.last_name}`}
            description={getPlayerProfilePresentation(player).description}
            actions={
              <Link
                to="/players"
                className="rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                Back to players
              </Link>
            }
          />

          <dl className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatBlock label="Position" value={player.position} />
            <StatBlock
              label="Jersey"
              value={getPlayerProfilePresentation(player).jersey}
            />
            <StatBlock
              label="Team association"
              value={getPlayerProfilePresentation(player).teamAbbreviation}
            />
            <StatBlock
              label="Division"
              value={getPlayerProfilePresentation(player).division}
            />
          </dl>

          <div className="mt-5 flex flex-wrap gap-2 text-sm">
            <span className="rounded-full bg-amber-100 px-3 py-1 font-semibold text-amber-900">
              {getPlayerActivityLabel(player)}
            </span>
            <span className="rounded-full bg-slate-200 px-3 py-1 font-semibold text-slate-700">
              {getPlayerTeamLabel(player)}
            </span>
          </div>

          <div className="mt-12 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-semibold text-slate-950">Team Association</h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              {player.team ? (
                <>
                  The provider catalog associates {player.first_name}{' '}
                  {player.last_name} with the{' '}
                  <Link
                    to={`/teams/${player.team.id}`}
                    className="font-semibold text-cyan-700 hover:text-cyan-800"
                  >
                    {player.team.city} {player.team.name}
                  </Link>
                  . This association is{' '}
                  {player.team_affiliation_status === 'verified_current'
                    ? 'verified as current.'
                    : 'historical or unverified and should not be read as a current roster assignment.'}
                </>
              ) : (
                <>
                  No verified team association is available for {player.first_name}{' '}
                  {player.last_name}. This does not establish free-agent status.
                </>
              )}
            </p>
          </div>

          <div className="mt-12">
            <div className="mb-5">
              <p className="text-sm font-semibold uppercase tracking-wide text-cyan-700">
                Analytics
              </p>
              <h2 className="mt-2 text-xl font-semibold text-slate-950">
                Player Performance
              </h2>
            </div>
            {isAnalyticsLoading ? (
              <LoadingState label="Loading player analytics..." />
            ) : null}
            {analyticsError ? <ErrorState message={analyticsError} /> : null}
            {!isAnalyticsLoading && !analyticsError && !analytics ? (
              <EmptyState
                title="No analytics found"
                description="Player analytics are not available for this player yet."
              />
            ) : null}
            {!isAnalyticsLoading &&
            !analyticsError &&
            analytics &&
            (analytics.availability === 'unavailable' ||
              analytics.games_played === 0) ? (
              <EmptyState
                title="Detailed player statistics unavailable"
                description={
                  analytics.availability_reason ??
                  'The verified free data integration does not provide player box scores for this record. Athena does not substitute invented zeroes.'
                }
              />
            ) : null}
            {!isAnalyticsLoading &&
            !analyticsError &&
            analytics &&
            analytics.availability !== 'unavailable' &&
            analytics.games_played > 0 ? (
              <div className="space-y-6">
                <AnalyticsGrid columns="four">
                  <StatCard
                    label="Points Per Game"
                    value={formatDecimal(analytics.points_per_game)}
                  />
                  <StatCard
                    label="Rebounds Per Game"
                    value={formatDecimal(analytics.rebounds_per_game)}
                  />
                  <StatCard
                    label="Assists Per Game"
                    value={formatDecimal(analytics.assists_per_game)}
                  />
                  <StatCard
                    label="Steals Per Game"
                    value={formatDecimal(analytics.steals_per_game)}
                  />
                  <StatCard
                    label="Turnovers Per Game"
                    value={formatDecimal(analytics.turnovers_per_game)}
                  />
                </AnalyticsGrid>

                <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="mb-4">
                    <h3 className="text-base font-semibold text-slate-950">
                      Recent Five Game Average
                    </h3>
                    <p className="mt-1 text-sm text-slate-600">
                      Available recent scoring average across up to five games.
                    </p>
                  </div>
                  <PlayerTrendChart
                    data={getPlayerTrendData(analytics.recent_five_points_per_game)}
                  />
                </div>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </section>
  );
}

function getPlayerTrendData(recentFivePointsPerGame: number | null | undefined) {
  if (typeof recentFivePointsPerGame !== 'number' || !Number.isFinite(recentFivePointsPerGame)) {
    return [];
  }

  return [
    {
      label: 'Recent 5',
      points: recentFivePointsPerGame,
    },
  ];
}
