import { PageHeader } from '../components/PageHeader';
import { EmptyState, UnavailableState } from '../components/status/RequestStates';

export function Watchlist() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <PageHeader
        eyebrow="Private workspace"
        title="Watchlist"
        description="A protected place to follow players you want to revisit as verified information changes."
      />

      <div className="mt-10">
        <UnavailableState
          title="Player saving is pending"
          description="Your account is protected, but watchlist storage will be designed after the NCAA player identity model is verified."
        />
      </div>

      <div className="mt-6">
        <EmptyState
          title="No saved players"
          description="This watchlist is empty. No sample or fictional players have been added."
        />
      </div>
    </section>
  );
}
