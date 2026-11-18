export function Home() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <p className="text-sm font-semibold uppercase tracking-wide text-cyan-700">
          NCAA talent discovery
        </p>
        <h1 className="mt-4 text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl">
          Athena Hidden Gems
        </h1>
        <p className="mt-6 text-lg leading-8 text-slate-600">
          Athena is transitioning to a focused NCAA player discovery platform.
          The reusable application foundation and account experience are ready;
          scouting data and discovery workflows will arrive in a later milestone.
        </p>
      </div>

      <aside className="mt-10 max-w-3xl rounded-xl border border-cyan-200 bg-cyan-50 p-5 text-sm leading-6 text-cyan-950">
        <p className="font-semibold">Cleanup milestone in progress</p>
        <p className="mt-1">
          Retired NBA game, simulation, and analysis experiences are no longer
          available. No replacement data is being presented until the NCAA data
          foundation is implemented and verified.
        </p>
      </aside>
    </section>
  );
}
