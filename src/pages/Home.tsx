import { Link } from 'react-router';

const featureLinks = [
  {
    title: 'Teams',
    description: 'Explore all provider-backed franchises, alignment, verified roster availability, and score-based summaries.',
    to: '/teams',
  },
  {
    title: 'Players',
    description: 'Search a paginated historical NBA catalog with explicit activity and team-affiliation confidence.',
    to: '/players',
  },
  {
    title: 'Games',
    description: 'Review real scheduled and completed games, then open a clearly labeled simulation lab.',
    to: '/games',
  },
];

export function Home() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <p className="text-sm font-semibold uppercase tracking-wide text-cyan-700">
          Basketball Analytics
        </p>
        <h1 className="mt-4 text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl">
          Athena Sports Intelligence
        </h1>
        <p className="mt-6 text-lg leading-8 text-slate-600">
          Explore provider-backed NBA teams, a searchable historical player
          catalog, real schedules and results, and an explicitly simulated
          WebSocket game experience.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link
            to="/games"
            className="rounded-md bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-cyan-600 focus:ring-offset-2"
          >
            Explore games
          </Link>
          <Link
            to="/players"
            className="rounded-md border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:border-cyan-400 hover:bg-cyan-50 focus:outline-none focus:ring-2 focus:ring-cyan-600 focus:ring-offset-2"
          >
            Search player catalog
          </Link>
        </div>
      </div>

      <aside className="mt-10 rounded-xl border border-cyan-200 bg-cyan-50 p-5 text-sm leading-6 text-cyan-950">
        <p className="font-semibold">Built for trustworthy exploration</p>
        <p className="mt-1">
          Athena distinguishes real records, unverified catalog metadata,
          unavailable statistics, and simulated events. It never fills data gaps
          with invented NBA performance.
        </p>
      </aside>

      <div className="mt-12 grid gap-4 sm:grid-cols-3">
        {featureLinks.map((feature) => (
          <Link
            key={feature.to}
            to={feature.to}
            className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-cyan-300 hover:shadow-md"
          >
            <h2 className="text-xl font-semibold text-slate-950">{feature.title}</h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              {feature.description}
            </p>
          </Link>
        ))}
      </div>
    </section>
  );
}
