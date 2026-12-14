import type { ReactNode } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import {
  getNcaaPlayerBreakout,
  getNcaaPlayerProfileBundle,
} from '../api/ncaa';
import { PageHeader } from '../components/PageHeader';
import { WatchlistButton } from '../components/WatchlistButton';
import { AnalyticsGrid } from '../components/analytics/AnalyticsGrid';
import { NcaaBreakoutEvidence } from '../components/analytics/NcaaBreakoutEvidence';
import { StatCard } from '../components/analytics/StatCard';
import {
  ErrorState,
  LoadingState,
  UnavailableState,
} from '../components/status/RequestStates';
import { useApiResource } from '../hooks/useApiResource';
import type {
  NcaaImpactComponent,
  NcaaBreakoutPlayerDetail,
  NcaaPlayerDetail,
  NcaaPlayerProfileBundle,
  NcaaSeason,
} from '../types/ncaa';
import { formatImpactScore } from '../utils/ncaaRankings';
import { getNcaaComparisonPath } from '../utils/ncaaComparisons';
import {
  formatAvailableNumber,
  formatAvailablePercentage,
  formatComponentObserved,
  formatComponentStabilized,
  getApProgramLabel,
  getNcaaPlayerProfilePath,
  getPlayerConferenceNames,
  getPlayerPositionLabel,
  getPlayerTeamNames,
  getSafeDiscoveryReturnPath,
  parseNcaaSeason,
} from '../utils/ncaaPlayers';

export function PlayerDetail() {
  const { athleteId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const parsedAthleteId = Number(athleteId);
  const isValidAthleteId =
    Number.isInteger(parsedAthleteId) && parsedAthleteId > 0;
  const requestedSeason = parseNcaaSeason(searchParams.get('season'));
  const selectedSeason = requestedSeason ?? 2027;
  const returnPath = getSafeDiscoveryReturnPath(searchParams.get('from'));
  const hasValidSeason =
    searchParams.get('season') === null || requestedSeason !== null;
  const routeError = !isValidAthleteId
    ? 'Athlete ID must be a positive integer.'
    : !hasValidSeason
      ? 'Season must be 2026 or 2027.'
      : null;

  const { data, error, isLoading, retry } = useApiResource(
    (signal) => {
      if (!isValidAthleteId) {
        return Promise.reject(new Error('Athlete ID must be a positive integer.'));
      }
      if (!hasValidSeason) {
        return Promise.reject(new Error('Season must be 2026 or 2027.'));
      }
      return getNcaaPlayerProfileBundle(
        parsedAthleteId,
        selectedSeason,
        signal,
      );
    },
    [parsedAthleteId, selectedSeason, isValidAthleteId, hasValidSeason],
  );
  const breakoutResource = useApiResource(
    (signal) => {
      if (!isValidAthleteId || !hasValidSeason) {
        return Promise.reject(new Error('A valid player and season are required.'));
      }
      return getNcaaPlayerBreakout(parsedAthleteId, selectedSeason, signal);
    },
    [parsedAthleteId, selectedSeason, isValidAthleteId, hasValidSeason],
  );

  return (
    <PlayerProfileView
      bundle={data}
      error={routeError ?? error}
      isLoading={isLoading}
      selectedSeason={selectedSeason}
      returnPath={returnPath}
      onSeasonChange={(season) =>
        setSearchParams({
          season: String(season),
          ...(returnPath ? { from: returnPath } : {}),
        })
      }
      onRetry={retry}
      breakout={breakoutResource.data}
      breakoutError={breakoutResource.error}
      isBreakoutLoading={breakoutResource.isLoading}
      onBreakoutRetry={breakoutResource.retry}
      watchlistAction={(player) => (
        <WatchlistButton
          athleteId={player.athlete_id}
          athleteName={player.display_name}
        />
      )}
    />
  );
}

interface PlayerProfileViewProps {
  bundle: NcaaPlayerProfileBundle | null;
  error: string | null;
  isLoading: boolean;
  selectedSeason: NcaaSeason;
  returnPath: string | null;
  onSeasonChange: (season: NcaaSeason) => void;
  onRetry: () => void;
  breakout?: NcaaBreakoutPlayerDetail | null;
  breakoutError?: string | null;
  isBreakoutLoading?: boolean;
  onBreakoutRetry?: () => void;
  watchlistAction?: (player: NcaaPlayerDetail) => ReactNode;
}

export function PlayerProfileView({
  bundle,
  error,
  isLoading,
  selectedSeason,
  returnPath,
  onSeasonChange,
  onRetry,
  breakout = null,
  breakoutError = null,
  isBreakoutLoading = false,
  onBreakoutRetry = () => undefined,
  watchlistAction,
}: PlayerProfileViewProps) {
  const player = bundle?.selected ?? null;
  const rankingsPath = returnPath?.startsWith('/rankings')
    ? returnPath
    : `/rankings?season=${selectedSeason}`;
  const explorerPath = returnPath?.startsWith('/players')
    ? returnPath
    : `/players?season=${selectedSeason}`;

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      {isLoading ? <LoadingState label="Loading NCAA player profile..." /> : null}
      {!isLoading && error ? (
        <div className="space-y-4">
          <ErrorState message={error} />
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onRetry}
              className="rounded-md bg-slate-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Retry profile
            </button>
            <Link
              to={returnPath ?? `/players?season=${selectedSeason}`}
              className="rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              Return to discovery
            </Link>
          </div>
        </div>
      ) : null}

      {!isLoading && !error && player && bundle ? (
        <>
          <PageHeader
            eyebrow={`${player.season === 2027 ? 'Provisional ' : ''}${seasonLabel(player.season)} profile`}
            title={player.display_name}
            description={`${getPlayerPositionLabel(player)} · ${getPlayerTeamNames(player)} · ${getPlayerConferenceNames(player)}`}
            actions={
              <div className="flex flex-wrap gap-2">
                {watchlistAction?.(player)}
                <Link
                  to={getNcaaComparisonPath([
                    {
                      athlete_id: player.athlete_id,
                      season: player.season as NcaaSeason,
                    },
                  ])}
                  className="rounded-md bg-slate-950 px-3 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
                >
                  Compare this player
                </Link>
                <Link
                  to={explorerPath}
                  className="rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
                >
                  {returnPath?.startsWith('/players')
                    ? 'Back to Player Explorer'
                    : 'Player Explorer'}
                </Link>
                <Link
                  to={rankingsPath}
                  className="rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
                >
                  {returnPath?.startsWith('/rankings')
                    ? 'Back to Rankings'
                    : 'Rankings'}
                </Link>
              </div>
            }
          />

          <div className="mt-8 flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-end sm:justify-between">
            <label className="text-sm font-semibold text-slate-700">
              Selected season
              <select
                value={selectedSeason}
                onChange={(event) =>
                  onSeasonChange(Number(event.target.value) as NcaaSeason)
                }
                className="mt-2 block min-w-56 rounded-md border border-slate-300 bg-white px-3 py-2 font-normal text-slate-950 outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
              >
                <option value={2027}>2026–27 (current)</option>
                <option value={2026}>2025–26</option>
              </select>
            </label>
            <p className="max-w-2xl text-sm leading-6 text-slate-600">
              Seasons are scored independently. Incomplete 2027 totals should not
              be compared directly with completed 2026 totals.
            </p>
          </div>

          {player.season_status === 'provisional' ? (
            <p className="mt-5 rounded-lg border border-violet-200 bg-violet-50 px-4 py-3 text-sm text-violet-950">
              <span className="font-semibold">Provisional current-season profile.</span>{' '}
              Statistics, reliability, eligibility, and ranking can change as more
              games are recorded.
            </p>
          ) : null}

          <PlayerInformation
            player={player}
            bundle={bundle}
            returnPath={returnPath}
          />
          <SeasonStatistics player={player} />
          <ImpactScore player={player} />
          <NcaaBreakoutEvidence
            breakout={breakout}
            error={breakoutError}
            isLoading={isBreakoutLoading}
            onRetry={onBreakoutRetry}
          />
          <HiddenGemClassification player={player} />

          <p className="mt-8 text-xs leading-5 text-slate-500">
            Method {player.methodology_version} · Data cutoff{' '}
            {player.data_cutoff ? new Date(player.data_cutoff).toLocaleString() : 'unavailable'}
          </p>
        </>
      ) : null}
    </section>
  );
}

function PlayerInformation({
  player,
  bundle,
  returnPath,
}: {
  player: NcaaPlayerDetail;
  bundle: NcaaPlayerProfileBundle;
  returnPath: string | null;
}) {
  return (
    <section className="mt-10" aria-labelledby="player-information-heading">
      <h2 id="player-information-heading" className="text-2xl font-bold text-slate-950">
        Player information
      </h2>
      <dl className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Position group" value={getPlayerPositionLabel(player)} />
        <StatCard label="Team" value={getPlayerTeamNames(player)} />
        <StatCard label="Conference" value={getPlayerConferenceNames(player)} />
        <StatCard
          label="Roster status"
          value={player.on_roster ? 'Roster record available' : 'No roster record'}
        />
      </dl>

      {player.affiliations.length > 0 ? (
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {player.affiliations.map((affiliation) => (
            <div
              key={affiliation.team_id}
              className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm"
            >
              <h3 className="font-semibold text-slate-950">{affiliation.team_name}</h3>
              <p className="mt-1 text-sm text-slate-600">
                {affiliation.conference ?? 'Conference unavailable'}
              </p>
              <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-slate-500">Roster position</dt>
                  <dd className="mt-1 font-medium text-slate-800">
                    {affiliation.roster_position ?? 'Unavailable'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Jersey</dt>
                  <dd className="mt-1 font-medium text-slate-800">
                    {affiliation.jersey ?? 'Unavailable'}
                  </dd>
                </div>
              </dl>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-5">
          <UnavailableState description="No verified team affiliation is available for this player-season record." />
        </div>
      )}

      <div className="mt-8 rounded-xl border border-slate-200 bg-slate-100 p-5">
        <h3 className="font-semibold text-slate-950">Available season affiliations</h3>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          These are provider-backed season associations for the same Athena athlete
          ID. A team change is not labeled a transfer without additional evidence.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {bundle.seasons.map((season) => (
            <Link
              key={season.season}
              to={getNcaaPlayerProfilePath(
                player.athlete_id,
                season.season as NcaaSeason,
                returnPath ?? undefined,
              )}
              className="rounded-lg border border-slate-200 bg-white p-4 transition hover:border-cyan-300"
            >
              <span className="font-semibold text-slate-950">
                {seasonLabel(season.season)}
              </span>
              <span className="mt-1 block text-sm text-slate-600">
                {getPlayerTeamNames(season)} · {getPlayerConferenceNames(season)}
              </span>
            </Link>
          ))}
        </div>
        {bundle.historyStatus === 'not_found' ? (
          <p className="mt-3 text-sm text-slate-500">
            No additional supported-season record was available.
          </p>
        ) : null}
        {bundle.historyStatus === 'error' ? (
          <p className="mt-3 text-sm text-amber-700">
            The additional supported season could not be loaded. The selected
            season remains available.
          </p>
        ) : null}
      </div>
    </section>
  );
}

function SeasonStatistics({ player }: { player: NcaaPlayerDetail }) {
  const statistics = player.statistics;
  return (
    <section className="mt-12" aria-labelledby="season-statistics-heading">
      <h2 id="season-statistics-heading" className="text-2xl font-bold text-slate-950">
        Season totals
      </h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">
        Provider season totals for {seasonLabel(player.season)}. These values are
        not per-game or per-40 rates.
      </p>
      {!statistics ? (
        <div className="mt-5">
          <UnavailableState
            title="Roster-only player"
            description="A roster membership is available, but no player-season statistical record is stored. Missing statistics are not treated as zero."
          />
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          <AnalyticsGrid columns="four">
            <StatCard label="Games" value={formatAvailableNumber(statistics.games, 0)} />
            <StatCard label="Minutes" value={formatAvailableNumber(statistics.minutes, 0)} />
            <StatCard label="Points" value={formatAvailableNumber(statistics.points, 0)} />
            <StatCard label="Rebounds" value={formatAvailableNumber(statistics.rebounds, 0)} />
            <StatCard label="Assists" value={formatAvailableNumber(statistics.assists, 0)} />
            <StatCard label="Steals" value={formatAvailableNumber(statistics.steals, 0)} />
            <StatCard label="Blocks" value={formatAvailableNumber(statistics.blocks, 0)} />
            <StatCard label="Turnovers" value={formatAvailableNumber(statistics.turnovers, 0)} />
          </AnalyticsGrid>
          <AnalyticsGrid>
            <StatCard
              label="Field-goal attempts"
              value={formatAvailableNumber(statistics.field_goals_attempted, 0)}
              helperText="Season total; made field goals are not exposed by this API."
            />
            <StatCard
              label="Free-throw attempts"
              value={formatAvailableNumber(statistics.free_throws_attempted, 0)}
              helperText="Season total."
            />
            <StatCard
              label="Observed true shooting"
              value={formatAvailablePercentage(statistics.observed_true_shooting)}
              helperText="Unavailable when no shooting possessions were attempted."
            />
          </AnalyticsGrid>
        </div>
      )}
    </section>
  );
}

function ImpactScore({ player }: { player: NcaaPlayerDetail }) {
  return (
    <section className="mt-12" aria-labelledby="impact-score-heading">
      <h2 id="impact-score-heading" className="text-2xl font-bold text-slate-950">
        Athena Impact Score
      </h2>
      <p className="mt-2 max-w-4xl text-sm leading-6 text-slate-600">
        The seven components use stabilized per-40 production or stabilized true
        shooting, then position-aware season percentiles. Component contribution is
        its weighted share of the 0–100 score; it is not a season total.
      </p>

      <div className="mt-5">
        <AnalyticsGrid columns="four">
          <StatCard label="Impact Score" value={formatImpactScore(player.impact_score)} />
          <StatCard label="Global rank" value={player.rank === null ? 'Unavailable' : `#${player.rank}`} />
          <StatCard label="Eligibility" value={player.eligible ? 'Eligible' : 'Not eligible'} />
          <StatCard
            label="Sample confidence"
            value={player.confidence?.level ?? 'Unavailable'}
            helperText={
              player.confidence
                ? `${formatAvailablePercentage(player.confidence.overall_reliability)} overall · ${formatAvailablePercentage(player.confidence.minute_reliability)} minutes · ${formatAvailablePercentage(player.confidence.shooting_reliability)} shooting`
                : 'No scored statistical sample is available.'
            }
          />
        </AnalyticsGrid>
      </div>

      {!player.eligible ? (
        <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950">
          <p className="font-semibold">No eligible Impact Score</p>
          <p className="mt-2 leading-6">
            {player.eligibility_reasons.length > 0
              ? player.eligibility_reasons.map(humanizeReason).join('; ')
              : 'The player does not meet this season’s scoring requirements.'}
            . Missing inputs remain unavailable rather than becoming zeros.
          </p>
        </div>
      ) : null}

      {player.components.length > 0 ? (
        <ComponentBreakdown components={player.components} />
      ) : (
        <div className="mt-5">
          <UnavailableState description="No scoring components are available for this player-season record." />
        </div>
      )}
    </section>
  );
}

function ComponentBreakdown({ components }: { components: NcaaImpactComponent[] }) {
  return (
    <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
      <table className="min-w-full border-collapse text-left text-sm">
        <thead className="bg-slate-950 text-xs uppercase tracking-wide text-slate-200">
          <tr>
            <th scope="col" className="px-4 py-3">Component</th>
            <th scope="col" className="px-4 py-3">Observed</th>
            <th scope="col" className="px-4 py-3">Stabilized</th>
            <th scope="col" className="px-4 py-3">Reliability</th>
            <th scope="col" className="px-4 py-3">Effective percentile</th>
            <th scope="col" className="px-4 py-3">Weight</th>
            <th scope="col" className="px-4 py-3">Score contribution</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {components.map((component) => (
            <tr key={component.key}>
              <th scope="row" className="px-4 py-4 font-semibold text-slate-950">
                {component.label}
                <span className="mt-1 block text-xs font-normal text-slate-500">
                  {component.direction === 'lower' ? 'Lower is better' : 'Higher is better'}
                </span>
              </th>
              <td className="px-4 py-4 text-slate-700">{formatComponentObserved(component)}</td>
              <td className="px-4 py-4 text-slate-700">{formatComponentStabilized(component)}</td>
              <td className="px-4 py-4 text-slate-700">{formatAvailablePercentage(component.reliability)}</td>
              <td className="px-4 py-4 text-slate-700">{formatAvailablePercentage(component.effective_percentile)}</td>
              <td className="px-4 py-4 text-slate-700">{formatAvailablePercentage(component.weight)}</td>
              <td className="px-4 py-4 font-semibold text-slate-950">
                {component.contribution === null
                  ? 'Unavailable'
                  : `${formatAvailableNumber(component.contribution * 100, 1)} pts`}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function HiddenGemClassification({ player }: { player: NcaaPlayerDetail }) {
  const hiddenGem = player.hidden_gem;
  const apContext = player.ap_context;
  return (
    <section className="mt-12" aria-labelledby="hidden-gem-heading">
      <h2 id="hidden-gem-heading" className="text-2xl font-bold text-slate-950">
        Hidden Gem classification
      </h2>
      <div className="mt-5 grid gap-5 lg:grid-cols-[0.8fr_1.2fr]">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-wide text-cyan-700">
            Classification
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-950">
            {hiddenGem
              ? hiddenGem.qualifies
                ? 'Qualifies as a Hidden Gem'
                : 'Does not currently qualify'
              : 'Unavailable'}
          </p>
          {hiddenGem ? (
            <>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                Impact percentile: {formatAvailablePercentage(hiddenGem.impact_percentile)} ·
                Minimum conference standing: {' '}
                {formatAvailablePercentage(hiddenGem.minimum_conference_percentile)}
              </p>
              {hiddenGem.reasons.length > 0 ? (
                <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-slate-600">
                  {hiddenGem.reasons.map((reason) => (
                    <li key={reason}>{humanizeReason(reason)}</li>
                  ))}
                </ul>
              ) : null}
            </>
          ) : (
            <p className="mt-3 text-sm leading-6 text-slate-600">
              Classification requires an eligible Impact Score and sufficient peer context.
            </p>
          )}
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-amber-950">
          <p className="text-sm font-semibold uppercase tracking-wide">Team-level AP context</p>
          <p className="mt-2 text-xl font-bold">{getApProgramLabel(apContext.program_status)}</p>
          {apContext.teams.length > 0 ? (
            <ul className="mt-4 space-y-2 text-sm">
              {apContext.teams.map((team) => (
                <li key={team.team_id}>
                  <span className="font-semibold">{team.team_name}</span> — {team.entries}{' '}
                  {team.entries === 1 ? 'entry' : 'entries'}; best rank{' '}
                  {team.best_rank === null ? 'unavailable' : `#${team.best_rank}`}
                </li>
              ))}
            </ul>
          ) : null}
          <p className="mt-4 text-sm leading-6 text-amber-900">
            {apContext.disclaimer} AP evidence measures team-level exposure; it
            does not measure individual scouting attention.
          </p>
        </div>
      </div>
    </section>
  );
}

function humanizeReason(reason: string): string {
  return reason
    .replace(/_/g, ' ')
    .replace(/^./, (character: string) => character.toUpperCase());
}

function seasonLabel(season: number): string {
  return season === 2027 ? '2026–27' : '2025–26';
}
