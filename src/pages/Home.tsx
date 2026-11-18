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
    title: 'Connect trustworthy data',
    description: 'Verify coverage, definitions, season boundaries, and missing values before analysis.',
  },
  {
    title: 'Create comparable context',
    description: 'Consider playing time, position, role, and sample size alongside available production.',
  },
  {
    title: 'Explain every signal',
    description: 'Show why a player surfaces, what evidence supports it, and what limitations remain.',
  },
] as const;

const features = [
  ['Hidden Gem Rankings', 'A planned ranked discovery view with visible eligibility and scoring context.'],
  ['Athena Impact Score', 'A future explainable summary—not a black-box claim or substitute for evaluation.'],
  ['Breakout Detection', 'Planned signals for meaningful recent improvement with sample-size safeguards.'],
  ['Player Intelligence Profiles', 'A future home for verified performance, trends, context, and limitations.'],
  ['Player Comparisons', 'Side-by-side views designed around comparable measures and player roles.'],
  ['Authenticated Watchlists', 'A private workspace for returning to players as verified information changes.'],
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
              Athena Hidden Gems is being built to help fans, analysts, and
              aspiring scouts discover overlooked players through transparent,
              data-driven performance analysis.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to={ROUTES.rankings}
                className="rounded-md bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300 focus:outline-none focus:ring-2 focus:ring-cyan-300 focus:ring-offset-2 focus:ring-offset-slate-950"
              >
                Explore the foundation
              </Link>
              <Link
                to={ROUTES.methodology}
                className="rounded-md border border-slate-600 px-5 py-3 text-sm font-semibold text-white transition hover:border-cyan-300 hover:bg-white/5 focus:outline-none focus:ring-2 focus:ring-cyan-300 focus:ring-offset-2 focus:ring-offset-slate-950"
              >
                Read the methodology
              </Link>
            </div>
          </div>

          <aside className="rounded-2xl border border-white/15 bg-white/10 p-6 shadow-2xl backdrop-blur sm:p-8">
            <p className="text-sm font-semibold uppercase tracking-wide text-cyan-300">
              Foundation status
            </p>
            <h2 className="mt-3 text-2xl font-semibold">Transparent from day one</h2>
            <p className="mt-4 text-sm leading-6 text-slate-300">
              NCAA data is not connected and no rankings or scores are currently
              calculated. Athena will show unavailable states until sources and
              methods are verified—never fabricated players or statistics.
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
          <p className="text-sm font-semibold uppercase tracking-wide text-cyan-700">How discovery will work</p>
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
        <p className="text-sm font-semibold uppercase tracking-wide text-cyan-700">Product roadmap</p>
        <h2 className="mt-3 max-w-3xl text-3xl font-bold tracking-tight text-slate-950">
          One connected player-intelligence workspace
        </h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(([title, description]) => (
            <article key={title} className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="font-semibold text-slate-950">{title}</h3>
              <p className="mt-3 text-sm leading-6 text-slate-600">{description}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
