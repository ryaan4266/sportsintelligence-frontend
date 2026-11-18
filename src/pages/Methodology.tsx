import { PageHeader } from '../components/PageHeader';

const plannedFactors = [
  {
    title: 'Performance relative to playing time',
    description:
      'Rate-based measures can help surface productive players whose opportunities differ, while raw totals remain visible for context.',
  },
  {
    title: 'Available box-score contributions',
    description:
      'Scoring, rebounding, assists, and other trustworthy statistics may contribute when the selected source provides them consistently.',
  },
  {
    title: 'Positional comparisons',
    description:
      'Players should be evaluated against relevant roles so that different on-court responsibilities are not treated as identical.',
  },
  {
    title: 'Minimum sample sizes',
    description:
      'Eligibility thresholds should reduce the influence of very small samples and always be shown alongside results.',
  },
  {
    title: 'Recent improvement',
    description:
      'Breakout signals may consider meaningful changes over time without allowing a brief streak to erase longer-term context.',
  },
  {
    title: 'Explainable scoring',
    description:
      'Every score should expose its inputs, weights, data window, and limitations so users can understand why a player appears.',
  },
] as const;

export function Methodology() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <PageHeader
        eyebrow="Transparency first"
        title="Planned Scouting Methodology"
        description="Athena is being designed to make player discovery understandable and inspectable—not to replace film study, coaching context, or human judgment."
      />

      <div className="mt-10 rounded-xl border border-amber-200 bg-amber-50 p-6 text-amber-950">
        <h2 className="text-lg font-semibold">Planned, not implemented</h2>
        <p className="mt-2 text-sm leading-6 text-amber-900">
          These principles describe the intended analytical direction. No Athena
          Impact Score, hidden-gem ranking, breakout calculation, weights, or
          eligibility thresholds have been implemented or validated yet.
        </p>
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {plannedFactors.map((factor, index) => (
          <article
            key={factor.title}
            className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div className="flex items-start gap-4">
              <span
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-cyan-100 text-sm font-bold text-cyan-800"
              >
                {index + 1}
              </span>
              <div>
                <h2 className="font-semibold text-slate-950">{factor.title}</h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  {factor.description}
                </p>
              </div>
            </div>
          </article>
        ))}
      </div>

      <div className="mt-10 rounded-xl bg-slate-950 p-6 text-slate-100 sm:p-8">
        <h2 className="text-xl font-semibold text-white">What validation must establish</h2>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-300">
          Before publication, Athena must verify source coverage, missing-data
          behavior, position labels, season boundaries, sample-size rules, and the
          stability of every calculation. Method changes should be documented rather
          than silently altering how players are evaluated.
        </p>
      </div>
    </section>
  );
}
