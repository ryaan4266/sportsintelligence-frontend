import { PageHeader } from '../components/PageHeader';
import { AnalyticsGrid } from '../components/analytics/AnalyticsGrid';
import { StatCard } from '../components/analytics/StatCard';
import { UnavailableState } from '../components/status/RequestStates';

export function Rankings() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <PageHeader
        eyebrow="Discovery workspace"
        title="Hidden Gem Rankings"
        description="A future evidence-based view of overlooked NCAA men's basketball players, with clear context for every ranking."
      />

      <dl className="mt-10">
        <AnalyticsGrid>
          <StatCard
            label="Ranking status"
            value="Pending"
            helperText="No ranking will be published before the source data and scoring method are validated."
          />
          <StatCard
            label="Data source"
            value="Unverified"
            helperText="Athena has not selected or connected an NCAA data provider."
          />
          <StatCard
            label="Method status"
            value="Planned"
            helperText="The intended factors are documented, but calculations are not implemented."
          />
        </AnalyticsGrid>
      </dl>

      <div className="mt-8">
        <UnavailableState
          title="Rankings are not available yet"
          description="NCAA player data integration and scoring validation are pending. Athena will not display sample rankings or invented performance values in their place."
        />
      </div>
    </section>
  );
}
