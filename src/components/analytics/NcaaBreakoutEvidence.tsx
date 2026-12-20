import type {
  NcaaBreakoutMetric,
  NcaaBreakoutPlayerDetail,
  NcaaBreakoutWindow,
} from '../../types/ncaa';
import {
  formatBreakoutComponent,
  formatBreakoutScore,
  getBreakoutConfidenceLabel,
  getBreakoutEligibilityLabel,
  getBreakoutReasonLabel,
  getBreakoutTierLabel,
} from '../../utils/ncaaBreakouts';
import { ErrorState, LoadingState } from '../status/RequestStates';
import { BreakoutDates } from './BreakoutDates';

interface NcaaBreakoutEvidenceProps {
  breakout: NcaaBreakoutPlayerDetail | null;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
}

export function NcaaBreakoutEvidence({
  breakout,
  isLoading,
  error,
  onRetry,
}: NcaaBreakoutEvidenceProps) {
  return (
    <section className="mt-10" aria-labelledby="breakout-evidence-heading">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-cyan-700">
            Athena Breakout Score
          </p>
          <h2 id="breakout-evidence-heading" className="mt-1 text-2xl font-bold">
            Breakout evidence
          </h2>
        </div>
        <p className="max-w-xl text-sm leading-6 text-slate-600">
          Breakout measures improvement versus this player’s own baseline. Impact
          Score separately measures season-level production and quality.
        </p>
      </div>

      <div className="mt-5">
        {isLoading ? <LoadingState label="Loading breakout evidence…" /> : null}
        {!isLoading && error ? (
          <div className="space-y-3">
            <ErrorState message={error} />
            <button
              type="button"
              onClick={onRetry}
              className="rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold hover:bg-slate-100"
            >
              Retry breakout evidence
            </button>
          </div>
        ) : null}
        {!isLoading && !error && breakout ? <EvidenceContent data={breakout} /> : null}
      </div>
    </section>
  );
}

function EvidenceContent({ data }: { data: NcaaBreakoutPlayerDetail }) {
  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap gap-2 text-xs font-semibold">
              <Badge value={getBreakoutTierLabel(data.tier)} tone="cyan" />
              <Badge
                value={getBreakoutEligibilityLabel(data.eligibility_class)}
                tone="violet"
              />
              <Badge
                value={`${getBreakoutConfidenceLabel(data.confidence?.level)} confidence`}
                tone="slate"
              />
            </div>
            <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-600">
              {getBreakoutReasonLabel(data.primary_reason) ??
                'The locked methodology did not produce a primary breakout explanation.'}
            </p>
          </div>
          <div className="shrink-0 sm:text-right">
            <p className="text-4xl font-bold text-slate-950">
              {formatBreakoutScore(data.score)}
            </p>
            <p className="text-sm text-slate-500">
              {data.rank === null ? 'No cohort rank' : `Rank #${data.rank}`}
            </p>
          </div>
        </div>

        {data.score === null ? (
          <p className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            No score is shown because the available evidence or reference population
            is insufficient. This is not a zero score.
          </p>
        ) : (
          <dl className="mt-5 grid gap-3 sm:grid-cols-3">
            <ComponentValue label="Improvement" value={data.improvement} />
            <ComponentValue label="Current quality" value={data.current_quality} />
            <ComponentValue label="Gated opportunity" value={data.opportunity} />
          </dl>
        )}
        <div className="mt-5 text-sm text-slate-600">
          <BreakoutDates
            evaluationCutoff={data.metadata.evaluation_cutoff}
            latestSourceGameAt={data.metadata.latest_source_game_at}
            isDemoSnapshot={data.metadata.is_demo_snapshot}
          />
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <WindowCard title="Recent window" window={data.recent_statistics} />
        <WindowCard title="Baseline window" window={data.baseline_statistics} />
      </div>

      {data.metrics.length > 0 ? (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <caption className="px-5 py-4 text-left text-lg font-bold text-slate-950">
              Stabilized metric evidence
            </caption>
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Metric</th>
                <th className="px-5 py-3">Baseline</th>
                <th className="px-5 py-3">Recent</th>
                <th className="px-5 py-3">Directional change</th>
                <th className="px-5 py-3">Reliability</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.metrics.map((metric) => (
                <MetricRow key={metric.code} metric={metric} />
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {data.persistence ? (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="font-bold text-slate-950">Leave-one-out robustness</h3>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Positive in {data.persistence.positive_count} of{' '}
            {data.persistence.iterations} recent-game omission checks. Minimum
            improvement {formatBreakoutComponent(data.persistence.minimum_improvement)}.
            {data.persistence.outlier_sensitive
              ? ' The result is flagged as sensitive to one recent game.'
              : ' No single recent game reverses the evidence.'}
          </p>
          <ul className="mt-3 flex flex-wrap gap-2 text-xs text-slate-600">
            {data.persistence.values.map((value) => (
              <li key={value.omitted_game_id} className="rounded bg-slate-100 px-2 py-1">
                Omit game {value.omitted_game_id}:{' '}
                {formatBreakoutComponent(value.improvement)}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {data.explanations.length > 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="font-bold text-slate-950">Why Athena surfaced this player</h3>
          <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-700">
            {data.explanations.map((explanation) => (
              <li key={`${explanation.code}-${explanation.metric}`}>
                <span className="font-semibold">{explanation.message}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950">
        <h3 className="font-bold">Evidence limits</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 leading-6">
          {data.data_quality_limitations.map((limitation) => (
            <li key={limitation}>{limitation}</li>
          ))}
          {data.data_quality_limitations.length === 0 ? (
            <li>No additional player-specific limitations were reported.</li>
          ) : null}
        </ul>
        <p className="mt-3 text-xs">
          Method {data.metadata.methodology_version}. The latest stored game marks
          available source coverage.
        </p>
      </div>
    </div>
  );
}

function WindowCard({
  title,
  window,
}: {
  title: string;
  window: NcaaBreakoutWindow | null;
}) {
  if (!window) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="font-bold">{title}</h3>
        <p className="mt-3 text-sm text-slate-600">Evidence unavailable.</p>
      </div>
    );
  }
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="font-bold text-slate-950">{title}</h3>
      <p className="mt-1 text-xs text-slate-500">
        {window.games} games · {formatNumber(window.minutes)} minutes
      </p>
      <dl className="mt-4 grid grid-cols-3 gap-3 text-sm">
        <Value label="Points" value={window.points} />
        <Value label="Rebounds" value={window.rebounds} />
        <Value label="Assists" value={window.assists} />
        <Value label="Steals" value={window.steals} />
        <Value label="Blocks" value={window.blocks} />
        <Value label="Turnovers" value={window.turnovers} />
        <Value label="Points / 40" value={window.points_per_40} />
        <Value label="True shooting" value={formatPercent(window.true_shooting)} />
        <Value
          label="Sample dates"
          value={`${formatDate(window.first_game_at)} – ${formatDate(window.last_game_at)}`}
        />
      </dl>
    </div>
  );
}

function MetricRow({ metric }: { metric: NcaaBreakoutMetric }) {
  return (
    <tr>
      <th scope="row" className="px-5 py-3 text-left font-semibold text-slate-900">
        {metric.label}
      </th>
      <td className="px-5 py-3">{formatMetric(metric.baseline_value, metric.unit)}</td>
      <td className="px-5 py-3">{formatMetric(metric.recent_value, metric.unit)}</td>
      <td className="px-5 py-3">
        {formatMetric(metric.directional_delta, metric.unit)}
      </td>
      <td className="px-5 py-3">{formatPercent(metric.paired_reliability)}</td>
    </tr>
  );
}

function Badge({ value, tone }: { value: string; tone: 'cyan' | 'violet' | 'slate' }) {
  const classes = {
    cyan: 'bg-cyan-100 text-cyan-900',
    violet: 'bg-violet-100 text-violet-900',
    slate: 'bg-slate-100 text-slate-700',
  }[tone];
  return <span className={`rounded-full px-2.5 py-1 ${classes}`}>{value}</span>;
}

function ComponentValue({ label, value }: { label: string; value: number | null }) {
  return (
    <div className="rounded-lg bg-slate-50 p-3">
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="mt-1 font-semibold">{formatBreakoutComponent(value)}</dd>
    </div>
  );
}

function Value({ label, value }: { label: string; value: number | string | null }) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="mt-1 font-semibold text-slate-950">
        {typeof value === 'number' ? formatNumber(value) : value ?? 'Unavailable'}
      </dd>
    </div>
  );
}

function formatMetric(value: number, unit: string): string {
  if (unit === 'true_shooting') return formatPercent(value);
  return `${formatNumber(value)} ${unit.replace('_', ' ')}`;
}

function formatPercent(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

function formatNumber(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function formatDate(value: string | null): string {
  if (!value) return 'unavailable';
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? 'unavailable' : date.toLocaleDateString();
}
