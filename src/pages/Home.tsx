import { Link } from 'react-router';
import { ROUTES } from '../routes';

const audiences = [
  {
    title: 'Basketball fans',
    description: 'Explore players beyond the most familiar names with the evidence kept in view.',
  },
  {
    title: 'Analysts',
    description: 'Use consistent filters and transparent measures as a starting point for deeper work.',
  },
  {
    title: 'Aspiring scouts',
    description: 'Build a repeatable discovery workflow while keeping film, role, and context central.',
  },
] as const;

const discoverySteps = [
  {
    title: 'Start with a season',
    description: 'Explore completed 2026 results or clearly provisional 2027 rankings without mixing their percentile populations.',
  },
  {
    title: 'Inspect the evidence',
    description: 'Open a player profile to see season totals, stabilized components, reliability, team context, and missing values.',
  },
  {
    title: 'Keep the limits visible',
    description: 'Use the score as a discovery signal while keeping film, role, competition, and human evaluation in the workflow.',
  },
] as const;

const features = [
  {
    title: 'Hidden Gem Rankings',
    description: 'Season-specific, position-aware rankings with eligibility, provisional status, and team-level exposure context.',
    to: ROUTES.rankings,
    action: 'View rankings',
  },
  {
    title: 'Player Explorer',
    description: 'Search verified NCAA athletes, including roster-only players whose statistics or Impact Score are unavailable.',
    to: ROUTES.players,
    action: 'Search players',
  },
  {
    title: 'Player Profiles',
    description: 'Review totals, seven stabilized scoring components, reliability, season affiliations, and AP program evidence.',
    to: ROUTES.players,
    action: 'Explore profiles',
  },
  {
    title: 'Transparent Methodology',
    description: 'Inspect the live component weights, eligibility thresholds, normalization rules, and model limitations.',
    to: ROUTES.methodology,
    action: 'Read methodology',
  },
] as const;

export function Home() {
  return (
    <>
      <section className="border-b border-slate-200 bg-gradient-to-br from-slate-950 via-slate-900 to-cyan-950 text-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-[1.25fr_0.75fr] lg:items-center lg:px-8">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-300">
              NCAA men's basketball discovery
            </p>
            <h1 className="mt-5 max-w-4xl text-4xl font-bold tracking-tight sm:text-6xl">
              Find the players the spotlight may have missed.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-300">
              Athena Hidden Gems helps fans, analysts, and aspiring scouts explore
              verified NCAA player records through transparent, season-specific
              box-score analysis.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to={ROUTES.rankings}
                className="rounded-md bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300 focus:outline-none focus:ring-2 focus:ring-cyan-300 focus:ring-offset-2 focus:ring-offset-slate-950"
              >
                View live rankings
              </Link>
              <Link
                to={ROUTES.players}
                className="rounded-md border border-slate-600 px-5 py-3 text-sm font-semibold text-white transition hover:border-cyan-300 hover:bg-white/5 focus:outline-none focus:ring-2 focus:ring-cyan-300 focus:ring-offset-2 focus:ring-offset-slate-950"
              >
                Search players
              </Link>
            </div>
          </div>

          <aside className="rounded-2xl border border-white/15 bg-white/10 p-6 shadow-2xl backdrop-blur sm:p-8">
            <p className="text-sm font-semibold uppercase tracking-wide text-cyan-300">
              Live discovery MVP
            </p>
            <h2 className="mt-3 text-2xl font-semibold">Transparent from day one</h2>
            <p className="mt-4 text-sm leading-6 text-slate-300">
              Real Division I data is available for 2026 and 2027 using methodology
              version athena-impact-v0.1.0. The completed 2026 season and provisional
              2027 season are evaluated independently.
            </p>
          </aside>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-wide text-cyan-700">Who Athena helps</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950">
            A clearer starting point for player discovery
          </h2>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {audiences.map((audience) => (
            <article key={audience.title} className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-slate-950">{audience.title}</h3>
              <p className="mt-3 text-sm leading-6 text-slate-600">{audience.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
          <p className="text-sm font-semibold uppercase tracking-wide text-cyan-700">How discovery works</p>
          <h2 className="mt-3 max-w-3xl text-3xl font-bold tracking-tight text-slate-950">
            Evidence first, context always
          </h2>
          <ol className="mt-10 grid gap-6 lg:grid-cols-3">
            {discoverySteps.map((step, index) => (
              <li key={step.title} className="flex gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-950 font-bold text-white">
                  {index + 1}
                </span>
                <div>
                  <h3 className="font-semibold text-slate-950">{step.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{step.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <p className="text-sm font-semibold uppercase tracking-wide text-cyan-700">Available now</p>
        <h2 className="mt-3 max-w-3xl text-3xl font-bold tracking-tight text-slate-950">
          A focused, inspectable discovery workflow
        </h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <article key={feature.title} className="flex flex-col rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="font-semibold text-slate-950">{feature.title}</h3>
              <p className="mt-3 flex-1 text-sm leading-6 text-slate-600">{feature.description}</p>
              <Link
                to={feature.to}
                className="mt-5 text-sm font-semibold text-cyan-700 hover:text-cyan-900"
              >
                {feature.action} →
              </Link>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
