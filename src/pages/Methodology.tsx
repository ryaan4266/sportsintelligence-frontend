import { getNcaaMethodology } from '../api/ncaa';
import { PageHeader } from '../components/PageHeader';
import {
  ErrorState,
  LoadingState,
} from '../components/status/RequestStates';
import { useApiResource } from '../hooks/useApiResource';
import type { NcaaMethodologyResponse } from '../types/ncaa';
import { formatDecimal, formatPercentage } from '../utils/formatters';

export function Methodology() {
  const { data, error, isLoading, retry } = useApiResource(
    (signal) => getNcaaMethodology(signal),
    [],
  );

  return (
    <MethodologyView
      methodology={data}
      error={error}
      isLoading={isLoading}
      onRetry={retry}
    />
  );
}

interface MethodologyViewProps {
  methodology: NcaaMethodologyResponse | null;
  error: string | null;
  isLoading: boolean;
  onRetry: () => void;
}

export function MethodologyView({
  methodology,
  error,
  isLoading,
  onRetry,
}: MethodologyViewProps) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <PageHeader
        eyebrow="Transparent by design"
        title="Athena Impact Score Methodology"
        description="A versioned, inspectable box-score model for NCAA player discovery—not a replacement for film study, role context, coaching information, or human judgment."
      />

      <div className="mt-8 grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-cyan-200 bg-cyan-50 p-5 text-sm leading-6 text-cyan-950">
          <p className="font-semibold">What the score does</p>
          <p className="mt-1 text-cyan-900">
            It combines stabilized scoring, efficiency, playmaking, rebounding,
            defensive events, and ball security into a season-specific 0–100
            discovery score.
          </p>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm leading-6 text-amber-950">
          <p className="font-semibold">What the score does not do</p>
          <p className="mt-1 text-amber-900">
            It does not measure defense away from box-score events, role, opponent
            strength, pace, lineup context, or individual scouting attention.
          </p>
        </div>
      </div>

      <div className="mt-8" aria-live="polite">
        {isLoading ? <LoadingState label="Loading live methodology..." /> : null}
        {!isLoading && error ? (
          <div className="space-y-4">
            <ErrorState message={error} />
            <button
              type="button"
              onClick={onRetry}
              className="rounded-md bg-slate-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Retry methodology
            </button>
          </div>
        ) : null}
        {!isLoading && !error && methodology ? (
          <MethodologyDetails methodology={methodology} />
        ) : null}
      </div>
    </section>
  );
}

function MethodologyDetails({
  methodology,
}: {
  methodology: NcaaMethodologyResponse;
}) {
  return (
    <div className="space-y-12">
      <section aria-labelledby="method-version-heading">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-cyan-700">
            Active methodology
          </p>
          <h2 id="method-version-heading" className="mt-2 text-2xl font-bold text-slate-950">
            {methodology.methodology_version}
          </h2>
          <p className="mt-3 max-w-4xl text-sm leading-6 text-slate-600">
            Percentiles are calculated independently within each season. Baselines
            use aggregate production and aggregate minutes, while component
            percentiles use eligible player-season records with that component
            available. Missing values are not converted to zeros.
          </p>
        </div>
      </section>

      <section aria-labelledby="components-heading">
        <h2 id="components-heading" className="text-2xl font-bold text-slate-950">
          Seven scoring components
        </h2>
        <p className="mt-2 max-w-4xl text-sm leading-6 text-slate-600">
          Production rates are normalized per 40 minutes and stabilized toward the
          season baseline. True shooting uses its own shooting-possession prior.
        </p>
        <div className="mt-5 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full border-collapse text-left text-sm">
            <thead className="bg-slate-950 text-xs uppercase tracking-wide text-slate-200">
              <tr>
                <th scope="col" className="px-4 py-3">Component</th>
                <th scope="col" className="px-4 py-3">Weight</th>
                <th scope="col" className="px-4 py-3">Direction</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {methodology.components.map((component) => (
                <tr key={component.key}>
                  <th scope="row" className="px-4 py-4 font-semibold text-slate-950">
                    {component.label}
                  </th>
                  <td className="px-4 py-4 text-slate-700">
                    {formatPercentage(component.weight)}
                  </td>
                  <td className="px-4 py-4 text-slate-700">
                    {component.direction === 'lower' ? 'Lower is better' : 'Higher is better'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="stabilization-heading">
        <h2 id="stabilization-heading" className="text-2xl font-bold text-slate-950">
          Stabilization and positional context
        </h2>
        <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <MethodCard
            label="Minute prior"
            value={`${formatDecimal(methodology.minute_stabilization, 0)} minutes`}
            description="Per-40 production is pulled toward the season baseline when playing time is limited."
          />
          <MethodCard
            label="Shooting prior"
            value={`${formatDecimal(methodology.shooting_possession_stabilization, 0)} possessions`}
            description="Observed true shooting is stabilized separately; no attempts remain unavailable rather than becoming a shooting result."
          />
          <MethodCard
            label="Global context"
            value={formatPercentage(methodology.global_percentile_weight)}
            description="The primary share of each effective component percentile."
          />
          <MethodCard
            label="Position context"
            value={formatPercentage(methodology.position_percentile_weight)}
            description="Used for known Guard, Forward, or Center groups with enough eligible peers; unknown positions use global context only."
          />
        </div>
      </section>

      <section aria-labelledby="eligibility-heading">
        <h2 id="eligibility-heading" className="text-2xl font-bold text-slate-950">
          Eligibility and available seasons
        </h2>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {methodology.eligibility.map((threshold) => (
            <article
              key={threshold.season}
              className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-xl font-semibold text-slate-950">
                  {seasonLabel(threshold.season)}
                </h3>
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                    threshold.status === 'provisional'
                      ? 'bg-violet-100 text-violet-900'
                      : 'bg-emerald-100 text-emerald-900'
                  }`}
                >
                  {threshold.status === 'provisional' ? 'Provisional' : 'Completed'}
                </span>
              </div>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                At least {threshold.minimum_games} games and{' '}
                {formatDecimal(threshold.minimum_minutes, 0)} total minutes, plus
                all inputs required by the seven components.
              </p>
            </article>
          ))}
        </div>
        <p className="mt-4 rounded-lg border border-violet-200 bg-violet-50 px-4 py-3 text-sm leading-6 text-violet-950">
          The 2027 threshold is intentionally lower for an incomplete season, but
          every 2027 score and Hidden Gem classification remains provisional. It
          should not be compared directly with completed-season totals.
        </p>
      </section>

      <section aria-labelledby="hidden-gem-method-heading">
        <h2 id="hidden-gem-method-heading" className="text-2xl font-bold text-slate-950">
          Hidden Gem classification
        </h2>
        <div className="mt-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm leading-6 text-slate-600">
            Hidden Gem status is separate from Impact Score. A player must be at
            least the {formatPercentage(methodology.hidden_gem_impact_percentile)}{' '}
            Impact percentile and at least the{' '}
            {formatPercentage(methodology.hidden_gem_conference_percentile)}{' '}
            percentile in every associated conference, with no associated program
            appearing at ranks 1–25 in the available AP snapshots.
          </p>
          <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
            {methodology.ap_visibility_disclaimer}
          </p>
        </div>
      </section>

      <section aria-labelledby="reproducibility-heading">
        <h2 id="reproducibility-heading" className="text-2xl font-bold text-slate-950">
          Reproducibility
        </h2>
        <div className="mt-5 rounded-xl bg-slate-950 p-6 text-sm leading-6 text-slate-300 sm:p-8">
          <p>{methodology.percentile_population}</p>
          <p className="mt-3">Tie-breaking: {methodology.tie_breaking}</p>
          <p className="mt-3">
            Methodology changes require a new version so historical explanations
            are not silently reinterpreted.
          </p>
        </div>
      </section>
    </div>
  );
}

function MethodCard({
  label,
  value,
  description,
}: {
  label: string;
  value: string;
  description: string;
}) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-bold text-slate-950">{value}</p>
      <p className="mt-3 text-sm leading-6 text-slate-600">{description}</p>
    </article>
  );
}

function seasonLabel(season: number): string {
  return season === 2027 ? '2026–27' : '2025–26';
}
