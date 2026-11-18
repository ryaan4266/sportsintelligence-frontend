import { PageHeader } from '../components/PageHeader';
import { PlayerTrendChart } from '../components/analytics/PlayerTrendChart';
import { UnavailableState } from '../components/status/RequestStates';

export function Compare() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <PageHeader
        eyebrow="Side-by-side context"
        title="Player Comparison"
        description="A planned workspace for comparing players with consistent measures, positional context, and visible sample sizes."
      />

      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        {['First player', 'Second player'].map((label) => (
          <label
            key={label}
            className="rounded-lg border border-slate-200 bg-white p-5 text-sm font-semibold text-slate-700 shadow-sm"
          >
            {label}
            <select
              disabled
              className="mt-2 block w-full cursor-not-allowed rounded-md border border-slate-300 bg-slate-100 px-3 py-2 font-normal text-slate-500"
            >
              <option>Available after data integration</option>
            </select>
          </label>
        ))}
      </div>

      <div className="mt-8">
        <UnavailableState
          title="Comparison data is not connected"
          description="Athena will enable player selection only when comparable, verified NCAA statistics are available."
        />
      </div>

      <div className="mt-8 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-950">Performance trend</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          This reusable chart will display verified trends without filling missing
          periods with fabricated values.
        </p>
        <div className="mt-5">
          <PlayerTrendChart data={[]} />
        </div>
      </div>
    </section>
  );
}
