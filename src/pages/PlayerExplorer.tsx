import { PageHeader } from '../components/PageHeader';
import { UnavailableState } from '../components/status/RequestStates';

export function PlayerExplorer() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <PageHeader
        eyebrow="Player discovery"
        title="Player Explorer"
        description="Search and filter verified NCAA player profiles once a suitable source has been evaluated and connected."
      />

      <div className="mt-10 grid gap-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-[minmax(0,1fr)_minmax(12rem,0.35fr)]">
        <label className="text-sm font-semibold text-slate-700">
          Search players
          <input
            type="search"
            disabled
            placeholder="Available after data integration"
            className="mt-2 block w-full cursor-not-allowed rounded-md border border-slate-300 bg-slate-100 px-3 py-2 font-normal text-slate-500"
          />
        </label>
        <label className="text-sm font-semibold text-slate-700">
          Position
          <select
            disabled
            className="mt-2 block w-full cursor-not-allowed rounded-md border border-slate-300 bg-slate-100 px-3 py-2 font-normal text-slate-500"
          >
            <option>All positions</option>
          </select>
        </label>
      </div>

      <div className="mt-8">
        <UnavailableState
          title="Player data integration is pending"
          description="No NCAA player records are connected. The retained player-card, search, and pagination foundations will be adapted only after the data contract is verified."
        />
      </div>
    </section>
  );
}
