import axios from 'axios';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import { getTemporaryApiErrorMessage } from '../api/client';
import {
  compareNcaaPlayers,
  getNcaaPlayerDetail,
  getNcaaPlayers,
} from '../api/ncaa';
import { PageHeader } from '../components/PageHeader';
import {
  NcaaComponentComparisonChart,
  NCAA_COMPARISON_COLOURS,
  NcaaProductionComparisonChart,
} from '../components/analytics/NcaaComparisonCharts';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  UnavailableState,
} from '../components/status/RequestStates';
import type {
  NcaaComparisonPlayer,
  NcaaImpactComponent,
  NcaaPlayerComparisonResponse,
  NcaaPlayerComparisonSelection,
  NcaaPlayerDiscovery,
  NcaaPlayerDiscoveryResponse,
  NcaaSeason,
  NcaaShootingLine,
} from '../types/ncaa';
import { formatDecimal } from '../utils/formatters';
import {
  formatNcaaSeasonLabel,
  getNcaaComparisonPlayerKey,
  getNcaaComparisonSearchParams,
  getNcaaComparisonSelectionKey,
  getNcaaComparisonUrlState,
  isDuplicateNcaaComparisonSelection,
  NCAA_COMPARISON_MAX_PLAYERS,
  NCAA_COMPARISON_MIN_PLAYERS,
  NCAA_COMPARISON_SEARCH_DEBOUNCE_MS,
  NCAA_COMPARISON_SEARCH_LIMIT,
  removeNcaaComparisonSelection,
  upsertNcaaComparisonSelection,
} from '../utils/ncaaComparisons';

interface RequestState<T> {
  data: T | null;
  error: string | null;
  isLoading: boolean;
  retry: () => void;
}

interface SelectionIdentityState {
  selectionKey: string | null;
  displayName: string | null;
  isLoading: boolean;
  unavailable: boolean;
}

export function Compare() {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlState = useMemo(
    () => getNcaaComparisonUrlState(searchParams),
    [searchParams],
  );
  const selections = urlState.selections;
  const selectionKey = selections
    .map(getNcaaComparisonSelectionKey)
    .join(',');
  const comparison = useComparisonRequest(selections, selectionKey);
  const [search, setSearch] = useState('');
  const [searchSeason, setSearchSeason] = useState<NcaaSeason>(2027);
  const [replaceIndex, setReplaceIndex] = useState<number | null>(null);
  const [selectionMessage, setSelectionMessage] = useState<string | null>(null);
  const [selectionNames, setSelectionNames] = useState<Record<string, string>>({});
  const searchRequest = usePlayerSearch(search, searchSeason);
  const loneSelection = selections.length === 1 ? selections[0] : null;
  const loneSelectionKey = loneSelection
    ? getNcaaComparisonSelectionKey(loneSelection)
    : null;
  const comparisonHasIdentity = Boolean(
    loneSelectionKey &&
      comparison.data?.players.some(
        (player) => getNcaaComparisonPlayerKey(player) === loneSelectionKey,
      ),
  );
  const shouldResolveIdentity = Boolean(
    loneSelectionKey &&
      !selectionNames[loneSelectionKey] &&
      !comparisonHasIdentity,
  );
  const identityResolution = useSelectionIdentityResolution(
    loneSelection,
    shouldResolveIdentity,
  );

  useEffect(() => {
    if (!comparison.data) {
      return;
    }
    setSelectionNames((current) => {
      const next = { ...current };
      for (const player of comparison.data?.players ?? []) {
        next[getNcaaComparisonPlayerKey(player)] = player.display_name;
      }
      return next;
    });
  }, [comparison.data]);

  useEffect(() => {
    const { selectionKey: resolvedKey, displayName } = identityResolution;
    if (!resolvedKey || !displayName) {
      return;
    }
    setSelectionNames((current) => ({
      ...current,
      [resolvedKey]: displayName,
    }));
  }, [identityResolution.selectionKey, identityResolution.displayName]);

  function updateSelections(nextSelections: NcaaPlayerComparisonSelection[]) {
    setSearchParams(getNcaaComparisonSearchParams(nextSelections));
    setSelectionMessage(null);
  }

  function selectPlayer(player: NcaaPlayerDiscovery) {
    const candidate: NcaaPlayerComparisonSelection = {
      athlete_id: player.athlete_id,
      season: searchSeason,
    };
    if (
      isDuplicateNcaaComparisonSelection(
        selections,
        candidate,
        replaceIndex,
      )
    ) {
      setSelectionMessage(
        'That athlete-season is already selected. Choose another season or player.',
      );
      return;
    }

    const nextSelections = upsertNcaaComparisonSelection(
      selections,
      candidate,
      replaceIndex,
    );
    setSelectionNames((current) => ({
      ...current,
      [getNcaaComparisonSelectionKey(candidate)]: player.display_name,
    }));
    updateSelections(nextSelections);
    setReplaceIndex(null);
    setSearch('');
  }

  function changeSeason(index: number, season: NcaaSeason) {
    const current = selections[index];
    if (!current) {
      return;
    }
    const candidate = { ...current, season };
    if (isDuplicateNcaaComparisonSelection(selections, candidate, index)) {
      setSelectionMessage(
        'That athlete-season is already selected. The same athlete can be compared only when each selection uses a different season.',
      );
      return;
    }
    updateSelections(
      selections.map((selection, selectionIndex) =>
        selectionIndex === index ? candidate : selection,
      ),
    );
  }

  return (
    <CompareView
      selections={selections}
      rejectedUrlValues={urlState.rejectedValues}
      selectionNames={selectionNames}
      identityResolution={identityResolution}
      selectionMessage={selectionMessage}
      replaceIndex={replaceIndex}
      search={search}
      searchSeason={searchSeason}
      searchRequest={searchRequest}
      comparison={comparison}
      onSearchChange={setSearch}
      onSearchSeasonChange={setSearchSeason}
      onSelectPlayer={selectPlayer}
      onRemove={(index) => {
        updateSelections(removeNcaaComparisonSelection(selections, index));
        if (replaceIndex === index) {
          setReplaceIndex(null);
        } else if (replaceIndex !== null && replaceIndex > index) {
          setReplaceIndex(replaceIndex - 1);
        }
      }}
      onReplace={(index) => {
        setReplaceIndex(index);
        setSearchSeason(selections[index]?.season ?? 2027);
        setSelectionMessage(null);
      }}
      onCancelReplace={() => setReplaceIndex(null)}
      onSeasonChange={changeSeason}
    />
  );
}

interface CompareViewProps {
  selections: NcaaPlayerComparisonSelection[];
  rejectedUrlValues: string[];
  selectionNames: Record<string, string>;
  identityResolution: SelectionIdentityState;
  selectionMessage: string | null;
  replaceIndex: number | null;
  search: string;
  searchSeason: NcaaSeason;
  searchRequest: RequestState<NcaaPlayerDiscoveryResponse>;
  comparison: RequestState<NcaaPlayerComparisonResponse>;
  onSearchChange: (search: string) => void;
  onSearchSeasonChange: (season: NcaaSeason) => void;
  onSelectPlayer: (player: NcaaPlayerDiscovery) => void;
  onRemove: (index: number) => void;
  onReplace: (index: number) => void;
  onCancelReplace: () => void;
  onSeasonChange: (index: number, season: NcaaSeason) => void;
}

export function CompareView({
  selections,
  rejectedUrlValues,
  selectionNames,
  identityResolution,
  selectionMessage,
  replaceIndex,
  search,
  searchSeason,
  searchRequest,
  comparison,
  onSearchChange,
  onSearchSeasonChange,
  onSelectPlayer,
  onRemove,
  onReplace,
  onCancelReplace,
  onSeasonChange,
}: CompareViewProps) {
  const canSearch =
    selections.length < NCAA_COMPARISON_MAX_PLAYERS || replaceIndex !== null;

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <PageHeader
        eyebrow="Side-by-side scouting context"
        title="Player Comparison"
        description="Compare two or three verified NCAA athlete-season records without changing Athena’s season-relative scoring methodology."
      />

      <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-950">
                Selected players
              </h2>
              <p className="mt-1 text-sm leading-6 text-slate-600">
                Choose 2–3 athlete-season records. Results update automatically and
                the URL can be shared.
              </p>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
              {selections.length}/{NCAA_COMPARISON_MAX_PLAYERS}
            </span>
          </div>

          {rejectedUrlValues.length > 0 ? (
            <p role="alert" className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
              One or more invalid, duplicate, or excess URL selections were ignored.
            </p>
          ) : null}
          {selectionMessage ? (
            <p role="alert" className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
              {selectionMessage}
            </p>
          ) : null}

          <div className="mt-5 space-y-3">
            {selections.map((selection, index) => {
              const key = getNcaaComparisonSelectionKey(selection);
              const resolvedPlayer = comparison.data?.players.find(
                (player) => getNcaaComparisonPlayerKey(player) === key,
              );
              const isResolvingIdentity =
                identityResolution.selectionKey === key &&
                identityResolution.isLoading;
              const identityUnavailable =
                identityResolution.selectionKey === key &&
                identityResolution.unavailable;
              const label =
                resolvedPlayer?.display_name ??
                selectionNames[key] ??
                (identityResolution.selectionKey === key
                  ? identityResolution.displayName
                  : null) ??
                (isResolvingIdentity
                  ? 'Resolving player…'
                  : `Athlete #${selection.athlete_id}`);
              return (
                <div
                  key={key}
                  className={`rounded-lg border p-4 ${
                    replaceIndex === index
                      ? 'border-cyan-400 bg-cyan-50'
                      : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <span
                        className="mt-1 h-3 w-3 shrink-0 rounded-full"
                        style={{ backgroundColor: NCAA_COMPARISON_COLOURS[index] }}
                        aria-hidden="true"
                      />
                      <div>
                        <p className="font-semibold text-slate-950">{label}</p>
                        {isResolvingIdentity ? (
                          <p role="status" className="mt-1 text-xs text-slate-500">
                            Loading athlete #{selection.athlete_id} for{' '}
                            {formatNcaaSeasonLabel(selection.season)}…
                          </p>
                        ) : identityUnavailable ? (
                          <p role="alert" className="mt-1 text-xs text-amber-700">
                            Player name unavailable. You can change the season,
                            replace, or remove this selection.
                          </p>
                        ) : (
                          <p className="mt-1 text-xs text-slate-500">
                            Athena athlete ID {selection.athlete_id}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-3 text-sm font-semibold">
                      <button
                        type="button"
                        onClick={() => onReplace(index)}
                        className="text-cyan-700 hover:text-cyan-900"
                      >
                        Replace
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemove(index)}
                        className="text-slate-500 hover:text-red-700"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                  <label className="mt-4 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Season
                    <select
                      value={selection.season}
                      onChange={(event) =>
                        onSeasonChange(
                          index,
                          Number(event.target.value) as NcaaSeason,
                        )
                      }
                      className="mt-2 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-normal normal-case tracking-normal text-slate-950 outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
                      aria-label={`Season for ${label}`}
                    >
                      <option value={2027}>2026–27 (provisional)</option>
                      <option value={2026}>2025–26 (completed)</option>
                    </select>
                  </label>
                </div>
              );
            })}
          </div>

          {selections.length === 0 ? (
            <p className="mt-5 rounded-lg border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-500">
              Search for a player to create the first selection.
            </p>
          ) : null}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-950">
                {replaceIndex === null
                  ? 'Find a player'
                  : `Replace selection ${replaceIndex + 1}`}
              </h2>
              <p className="mt-1 text-sm leading-6 text-slate-600">
                Search the existing NCAA player directory for the selected season.
              </p>
            </div>
            {replaceIndex !== null ? (
              <button
                type="button"
                onClick={onCancelReplace}
                className="text-sm font-semibold text-slate-600 hover:text-slate-950"
              >
                Cancel replacement
              </button>
            ) : null}
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-[0.7fr_1.3fr]">
            <label className="text-sm font-semibold text-slate-700">
              Search season
              <select
                value={searchSeason}
                onChange={(event) =>
                  onSearchSeasonChange(Number(event.target.value) as NcaaSeason)
                }
                disabled={!canSearch}
                className="mt-2 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-normal text-slate-950 outline-none disabled:cursor-not-allowed disabled:bg-slate-100 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
              >
                <option value={2027}>2026–27 (provisional)</option>
                <option value={2026}>2025–26 (completed)</option>
              </select>
            </label>
            <label className="text-sm font-semibold text-slate-700">
              Player name
              <input
                type="search"
                value={search}
                onChange={(event) => onSearchChange(event.target.value)}
                disabled={!canSearch}
                maxLength={100}
                placeholder="Enter at least two characters"
                className="mt-2 block w-full rounded-md border border-slate-300 px-3 py-2 font-normal text-slate-950 outline-none placeholder:text-slate-400 disabled:cursor-not-allowed disabled:bg-slate-100 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
              />
            </label>
          </div>

          {!canSearch ? (
            <p className="mt-4 text-sm text-slate-600">
              Three players are selected. Replace or remove a selection to search
              again.
            </p>
          ) : null}
          {canSearch && search.trim().length < 2 ? (
            <p className="mt-5 text-sm text-slate-500">
              Search results include roster-only athletes and records without an
              Impact Score.
            </p>
          ) : null}
          {canSearch && search.trim().length >= 2 && searchRequest.isLoading ? (
            <div className="mt-5">
              <LoadingState label="Searching NCAA players..." />
            </div>
          ) : null}
          {canSearch && !searchRequest.isLoading && searchRequest.error ? (
            <div className="mt-5 space-y-3">
              <ErrorState message={searchRequest.error} />
              <button
                type="button"
                onClick={searchRequest.retry}
                className="rounded-md bg-slate-950 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Retry search
              </button>
            </div>
          ) : null}
          {canSearch &&
          !searchRequest.isLoading &&
          !searchRequest.error &&
          searchRequest.data ? (
            searchRequest.data.items.length === 0 ? (
              <div className="mt-5">
                <EmptyState
                  title="No players found"
                  description="Try another name or season."
                />
              </div>
            ) : (
              <ul className="mt-5 divide-y divide-slate-200 overflow-hidden rounded-lg border border-slate-200">
                {searchRequest.data.items.map((player) => {
                  const candidate = {
                    athlete_id: player.athlete_id,
                    season: searchSeason,
                  };
                  const isDuplicate = isDuplicateNcaaComparisonSelection(
                    selections,
                    candidate,
                    replaceIndex,
                  );
                  return (
                    <li key={player.athlete_id} className="flex flex-col gap-3 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="font-semibold text-slate-950">
                          {player.display_name}
                        </p>
                        <p className="mt-1 text-sm text-slate-600">
                          {player.affiliations.map(({ team_name }) => team_name).join(', ') || 'Team unavailable'} · {player.position_group}
                        </p>
                        {!player.has_statistics ? (
                          <p className="mt-1 text-xs font-semibold text-amber-700">
                            Roster-only record
                          </p>
                        ) : null}
                      </div>
                      <button
                        type="button"
                        disabled={isDuplicate}
                        onClick={() => onSelectPlayer(player)}
                        className="rounded-md bg-slate-950 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
                      >
                        {isDuplicate
                          ? 'Already selected'
                          : replaceIndex === null
                            ? 'Add player'
                            : 'Use this player'}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )
          ) : null}
        </div>
      </div>

      <div className="mt-10" aria-live="polite">
        {selections.length < NCAA_COMPARISON_MIN_PLAYERS ? (
          <EmptyState
            title="Select at least two players"
            description="Athena will send one comparison request after two valid athlete-season selections are present."
          />
        ) : null}
        {selections.length >= NCAA_COMPARISON_MIN_PLAYERS && comparison.isLoading ? (
          <LoadingState label="Building player comparison..." />
        ) : null}
        {selections.length >= NCAA_COMPARISON_MIN_PLAYERS &&
        !comparison.isLoading &&
        comparison.error ? (
          <div className="space-y-4">
            <ErrorState message={comparison.error} />
            <button
              type="button"
              onClick={comparison.retry}
              className="rounded-md bg-slate-950 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Retry comparison
            </button>
          </div>
        ) : null}
        {selections.length >= NCAA_COMPARISON_MIN_PLAYERS &&
        !comparison.isLoading &&
        !comparison.error &&
        comparison.data ? (
          <ComparisonResults comparison={comparison.data} />
        ) : null}
      </div>
    </section>
  );
}

export function ComparisonResults({
  comparison,
}: {
  comparison: NcaaPlayerComparisonResponse;
}) {
  const players = comparison.players;
  const componentKeys = Array.from(
    new Set(players.flatMap((player) => player.components.map(({ key }) => key))),
  );

  return (
    <div className="space-y-12">
      <section aria-labelledby="comparison-overview-heading">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-cyan-700">
              Comparison ready
            </p>
            <h2 id="comparison-overview-heading" className="mt-1 text-3xl font-bold text-slate-950">
              Player overview
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            Method {comparison.methodology_version}
          </p>
        </div>

        {!comparison.same_season ? (
          <div className="mt-5 rounded-lg border border-amber-300 bg-amber-50 p-5 text-sm text-amber-950">
            <p className="font-semibold">Mixed-season comparison</p>
            <p className="mt-1 leading-6">
              Impact Scores, ranks, and percentiles use separate season populations
              and are not directly comparable across seasons. Athena does not
              calculate a cross-season score difference.
            </p>
          </div>
        ) : null}

        {comparison.warnings.length > 0 ? (
          <div className="mt-5 rounded-lg border border-violet-200 bg-violet-50 p-5 text-sm text-violet-950">
            <p className="font-semibold">Comparison context</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 leading-6">
              {comparison.warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {players.map((player, index) => (
            <PlayerOverviewCard key={getNcaaComparisonPlayerKey(player)} player={player} index={index} />
          ))}
        </div>
      </section>

      <ComparisonSection
        id="sample-size"
        title="Sample size"
        description="Availability and reliability are shown directly. Limited samples should carry less scouting confidence."
      >
        <ComparisonTable
          players={players}
          rows={[
            { label: 'Games', render: (player) => formatValue(player.statistics?.games, 0) },
            { label: 'Starts', render: (player) => formatValue(player.statistics?.starts, 0) },
            { label: 'Minutes', render: (player) => formatValue(player.statistics?.minutes, 0) },
            { label: 'Minute reliability', render: (player) => <ReliabilityValue value={player.confidence?.minute_reliability ?? null} /> },
            { label: 'Shooting reliability', render: (player) => <ReliabilityValue value={player.confidence?.shooting_reliability ?? null} /> },
            { label: 'Overall confidence', render: (player) => player.confidence?.level ?? 'Unavailable' },
          ]}
        />
      </ComparisonSection>

      <ComparisonSection
        id="statistical-production"
        title="Statistical production"
        description="Per-40 rates normalize playing time. Season totals appear as secondary context and are never substituted for missing rates."
      >
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <NcaaProductionComparisonChart players={players} />
        </div>
        <div className="mt-5">
          <ComparisonTable
            players={players}
            rows={[
              productionRow('Points', 'points'),
              productionRow('Rebounds', 'rebounds'),
              productionRow('Assists', 'assists'),
              productionRow('Steals', 'steals'),
              productionRow('Blocks', 'blocks'),
              productionRow('Turnovers', 'turnovers'),
            ]}
          />
        </div>
      </ComparisonSection>

      <ComparisonSection
        id="shooting-efficiency"
        title="Shooting efficiency"
        description="Observed percentages describe the recorded sample. Stabilized true shooting is Athena’s reliability-adjusted scoring-efficiency input."
      >
        <ComparisonTable
          players={players}
          rows={[
            shootingRow('Field goals', 'field_goals'),
            shootingRow('Two-point', 'two_point'),
            shootingRow('Three-point', 'three_point'),
            shootingRow('Free throws', 'free_throws'),
            { label: 'Observed true shooting', render: (player) => formatPercent(player.shooting?.observed_true_shooting) },
            { label: 'Stabilized true shooting', render: (player) => formatPercent(player.shooting?.stabilized_true_shooting) },
          ]}
        />
      </ComparisonSection>

      <ComparisonSection
        id="athena-impact"
        title="Athena Impact"
        description="Scores are season-relative, position-aware outputs from Athena Impact v0.1.0. No browser-side score or universal winner is calculated."
      >
        <ComparisonTable
          players={players}
          rows={[
            { label: 'Impact Score', render: (player) => formatValue(player.impact_score, 1) },
            { label: 'Global rank', render: (player) => player.rank === null ? 'Unavailable' : `#${player.rank}` },
            { label: 'Impact percentile', render: (player) => formatPercent(player.impact_percentile) },
            { label: 'Eligibility', render: (player) => player.eligible ? 'Eligible' : 'Not eligible' },
            { label: 'Confidence', render: (player) => player.confidence ? `${player.confidence.level} · ${formatPercent(player.confidence.overall_reliability)}` : 'Unavailable' },
            { label: 'Hidden Gem', render: (player) => player.hidden_gem ? player.hidden_gem.qualifies ? 'Qualifies' : 'Does not qualify' : 'Unavailable' },
          ]}
        />

        <div className="mt-5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <h3 className="font-semibold text-slate-950">Component percentiles</h3>
          <p className="mt-1 text-sm leading-6 text-slate-600">
            Effective component percentiles use each player’s own season and
            position context. Missing components are omitted from the chart.
          </p>
          <div className="mt-4">
            <NcaaComponentComparisonChart players={players} />
          </div>
        </div>

        <div className="mt-5">
          <ComparisonTable
            players={players}
            rows={componentKeys.map((key) => ({
              label:
                players
                  .flatMap((player) => player.components)
                  .find((component) => component.key === key)?.label ?? key,
              render: (player) => (
                <ComponentValue
                  component={player.components.find((component) => component.key === key) ?? null}
                />
              ),
            }))}
          />
        </div>
      </ComparisonSection>

      <section className="rounded-xl border border-slate-200 bg-slate-100 p-5 text-sm leading-6 text-slate-700">
        <h2 className="font-semibold text-slate-950">Comparison populations</h2>
        <ul className="mt-2 space-y-2">
          {comparison.populations.map((population) => (
            <li key={population.season}>
              <span className="font-semibold">
                {formatNcaaSeasonLabel(population.season)} · {population.season_status}
              </span>{' '}
              — {population.eligible_population.toLocaleString()} eligible and{' '}
              {population.ineligible_population.toLocaleString()} ineligible records.
              {' '}{population.percentile_population}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-slate-600">
          Policy: same-season Impact comparison only; universal winner not
          calculated; null values preserved.
        </p>
      </section>
    </div>
  );
}

function PlayerOverviewCard({
  player,
  index,
}: {
  player: NcaaComparisonPlayer;
  index: number;
}) {
  const affiliations = player.affiliations;
  const firstAffiliation = affiliations[0];
  return (
    <article className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="h-1.5" style={{ backgroundColor: NCAA_COMPARISON_COLOURS[index] }} />
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-xl font-bold text-slate-950">{player.display_name}</h3>
            <p className="mt-1 text-sm text-slate-600">
              {formatNcaaSeasonLabel(player.season)} · {player.position_group}
            </p>
          </div>
          {player.provisional ? (
            <span className="rounded-full bg-violet-100 px-2.5 py-1 text-xs font-semibold text-violet-800">
              Provisional
            </span>
          ) : (
            <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
              Completed
            </span>
          )}
        </div>
        <dl className="mt-5 space-y-3 text-sm">
          <OverviewItem label="Team" value={affiliations.map(({ team_name }) => team_name).join(', ') || 'Unavailable'} />
          <OverviewItem label="Conference" value={affiliations.map(({ conference }) => conference).filter(Boolean).join(', ') || 'Unavailable'} />
          <OverviewItem label="Height" value={formatHeight(firstAffiliation?.height_inches ?? null)} />
          <OverviewItem label="Weight" value={firstAffiliation?.weight_pounds ? `${firstAffiliation.weight_pounds} lb` : 'Unavailable'} />
        </dl>
        {!player.has_statistics ? (
          <div className="mt-5">
            <UnavailableState
              title="Roster-only athlete"
              description="No statistical or scoring comparison is available. Missing values remain unavailable."
            />
          </div>
        ) : null}
      </div>
    </article>
  );
}

function OverviewItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-2 last:border-0 last:pb-0">
      <dt className="text-slate-500">{label}</dt>
      <dd className="text-right font-medium text-slate-800">{value}</dd>
    </div>
  );
}

function ComparisonSection({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={`${id}-heading`}>
      <h2 id={`${id}-heading`} className="text-2xl font-bold text-slate-950">
        {title}
      </h2>
      <p className="mt-2 max-w-4xl text-sm leading-6 text-slate-600">
        {description}
      </p>
      <div className="mt-5">{children}</div>
    </section>
  );
}

interface ComparisonRow {
  label: string;
  render: (player: NcaaComparisonPlayer) => ReactNode;
}

function ComparisonTable({
  players,
  rows,
}: {
  players: NcaaComparisonPlayer[];
  rows: ComparisonRow[];
}) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
      <table className="min-w-[720px] w-full border-collapse text-left text-sm">
        <thead className="bg-slate-950 text-slate-100">
          <tr>
            <th scope="col" className="px-4 py-3 text-xs uppercase tracking-wide">
              Metric
            </th>
            {players.map((player, index) => (
              <th key={getNcaaComparisonPlayerKey(player)} scope="col" className="px-4 py-3">
                <span className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: NCAA_COMPARISON_COLOURS[index] }} aria-hidden="true" />
                  <span>
                    {player.display_name}
                    <span className="block text-xs font-normal text-slate-300">
                      {formatNcaaSeasonLabel(player.season)}
                    </span>
                  </span>
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {rows.map((row) => (
            <tr key={row.label}>
              <th scope="row" className="bg-slate-50 px-4 py-4 font-semibold text-slate-800">
                {row.label}
              </th>
              {players.map((player) => (
                <td key={getNcaaComparisonPlayerKey(player)} className="px-4 py-4 align-top text-slate-700">
                  {row.render(player)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ReliabilityValue({ value }: { value: number | null }) {
  if (value === null) {
    return <span className="text-slate-500">Unavailable</span>;
  }
  return (
    <div className="min-w-28">
      <span className="font-semibold text-slate-950">{formatPercent(value)}</span>
      <span className="mt-2 block h-2 overflow-hidden rounded-full bg-slate-200" aria-hidden="true">
        <span className="block h-full rounded-full bg-cyan-600" style={{ width: `${Math.max(0, Math.min(100, value * 100))}%` }} />
      </span>
    </div>
  );
}

function ComponentValue({ component }: { component: NcaaImpactComponent | null }) {
  if (!component) {
    return <span className="text-slate-500">Unavailable</span>;
  }
  return (
    <div>
      <p className="font-semibold text-slate-950">
        {formatPercent(component.effective_percentile)} effective percentile
      </p>
      <p className="mt-1 text-xs leading-5 text-slate-500">
        Observed {formatValue(component.observed, 2)} · Stabilized{' '}
        {formatValue(component.stabilized, 2)} · Reliability{' '}
        {formatPercent(component.reliability)}
      </p>
      <p className="mt-1 text-xs text-slate-500">
        Contribution{' '}
        {component.contribution === null
          ? 'unavailable'
          : `${formatDecimal(component.contribution * 100, 1)} pts`}
      </p>
    </div>
  );
}

function productionRow(
  label: string,
  field: 'points' | 'rebounds' | 'assists' | 'steals' | 'blocks' | 'turnovers',
): ComparisonRow {
  return {
    label,
    render: (player) => {
      const rate = player.per_40?.[field] ?? null;
      const total = player.statistics?.[field] ?? null;
      return (
        <div>
          <p className="font-semibold text-slate-950">
            {rate === null ? 'Unavailable' : `${formatDecimal(rate, 1)} per 40`}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {total === null ? 'Season total unavailable' : `${formatDecimal(total, 0)} season total`}
          </p>
        </div>
      );
    },
  };
}

function shootingRow(
  label: string,
  field: 'field_goals' | 'two_point' | 'three_point' | 'free_throws',
): ComparisonRow {
  return {
    label,
    render: (player) => formatShootingLine(player.shooting?.[field] ?? null),
  };
}

function formatShootingLine(line: NcaaShootingLine | null): ReactNode {
  if (!line) {
    return 'Unavailable';
  }
  return (
    <div>
      <p className="font-semibold text-slate-950">{formatPercent(line.percentage)}</p>
      <p className="mt-1 text-xs text-slate-500">
        {line.made === null || line.attempted === null
          ? 'Makes/attempts unavailable'
          : `${line.made}/${line.attempted}`}
      </p>
    </div>
  );
}

function formatValue(
  value: number | null | undefined,
  maximumFractionDigits = 1,
): string {
  return typeof value === 'number' && Number.isFinite(value)
    ? formatDecimal(value, maximumFractionDigits)
    : 'Unavailable';
}

function formatPercent(value: number | null | undefined): string {
  return typeof value === 'number' && Number.isFinite(value)
    ? new Intl.NumberFormat('en-US', {
        style: 'percent',
        maximumFractionDigits: 1,
      }).format(value)
    : 'Unavailable';
}

function formatHeight(heightInches: number | null): string {
  if (heightInches === null) {
    return 'Unavailable';
  }
  return `${Math.floor(heightInches / 12)}′ ${heightInches % 12}″`;
}

function useComparisonRequest(
  selections: NcaaPlayerComparisonSelection[],
  selectionKey: string,
): RequestState<NcaaPlayerComparisonResponse> {
  const [data, setData] = useState<NcaaPlayerComparisonResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [requestVersion, setRequestVersion] = useState(0);

  useEffect(() => {
    if (selections.length < NCAA_COMPARISON_MIN_PLAYERS) {
      setData(null);
      setError(null);
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();
    let isMounted = true;
    setData(null);
    setError(null);
    setIsLoading(true);

    void compareNcaaPlayers(selections, controller.signal)
      .then((response) => {
        if (isMounted) {
          setData(response);
        }
      })
      .catch((caughtError) => {
        if (isMounted && !controller.signal.aborted) {
          setError(getComparisonErrorMessage(caughtError));
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [selectionKey, requestVersion]);

  return {
    data,
    error,
    isLoading,
    retry: () => setRequestVersion((version) => version + 1),
  };
}

function useSelectionIdentityResolution(
  selection: NcaaPlayerComparisonSelection | null,
  shouldResolve: boolean,
): SelectionIdentityState {
  const selectionKey = selection
    ? getNcaaComparisonSelectionKey(selection)
    : null;
  const [state, setState] = useState<SelectionIdentityState>({
    selectionKey: null,
    displayName: null,
    isLoading: false,
    unavailable: false,
  });

  useEffect(() => {
    if (!selection || !selectionKey || !shouldResolve) {
      setState({
        selectionKey: null,
        displayName: null,
        isLoading: false,
        unavailable: false,
      });
      return;
    }

    const controller = new AbortController();
    let isMounted = true;
    setState({
      selectionKey,
      displayName: null,
      isLoading: true,
      unavailable: false,
    });

    void getNcaaPlayerDetail(
      selection.athlete_id,
      selection.season,
      controller.signal,
    )
      .then((player) => {
        if (isMounted) {
          setState({
            selectionKey,
            displayName: player.display_name,
            isLoading: false,
            unavailable: false,
          });
        }
      })
      .catch(() => {
        if (isMounted && !controller.signal.aborted) {
          setState({
            selectionKey,
            displayName: null,
            isLoading: false,
            unavailable: true,
          });
        }
      });

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [selectionKey, shouldResolve]);

  if (shouldResolve && selectionKey && state.selectionKey !== selectionKey) {
    return {
      selectionKey,
      displayName: null,
      isLoading: true,
      unavailable: false,
    };
  }

  return state;
}

function usePlayerSearch(
  search: string,
  season: NcaaSeason,
): RequestState<NcaaPlayerDiscoveryResponse> {
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [data, setData] = useState<NcaaPlayerDiscoveryResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [requestVersion, setRequestVersion] = useState(0);

  useEffect(() => {
    const timeoutId = window.setTimeout(
      () => setDebouncedSearch(search.trim()),
      NCAA_COMPARISON_SEARCH_DEBOUNCE_MS,
    );
    return () => window.clearTimeout(timeoutId);
  }, [search]);

  useEffect(() => {
    if (debouncedSearch.length < 2) {
      setData(null);
      setError(null);
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();
    let isMounted = true;
    setData(null);
    setError(null);
    setIsLoading(true);

    void getNcaaPlayers({
      season,
      search: debouncedSearch,
      limit: NCAA_COMPARISON_SEARCH_LIMIT,
      offset: 0,
      eligibleOnly: false,
      signal: controller.signal,
    })
      .then((response) => {
        if (isMounted) {
          setData(response);
        }
      })
      .catch((caughtError) => {
        if (isMounted && !controller.signal.aborted) {
          setError(getComparisonErrorMessage(caughtError));
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [debouncedSearch, season, requestVersion]);

  return {
    data,
    error,
    isLoading,
    retry: () => setRequestVersion((version) => version + 1),
  };
}

function getComparisonErrorMessage(error: unknown): string {
  const temporaryError = getTemporaryApiErrorMessage(error);
  if (temporaryError) return temporaryError;

  if (axios.isAxiosError(error)) {
    if (error.response?.status === 404) {
      return 'A selected athlete-season record could not be found. Update the selections and try again.';
    }
    if (error.response?.status === 400 || error.response?.status === 422) {
      return 'The backend rejected one or more comparison selections.';
    }
    if (error.response?.status) {
      return 'The backend returned an error while loading comparison data.';
    }
  }
  return error instanceof Error
    ? error.message
    : 'Something went wrong while loading comparison data.';
}
