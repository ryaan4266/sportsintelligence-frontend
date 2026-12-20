interface BreakoutDatesProps {
  evaluationCutoff: string;
  latestSourceGameAt?: string | null;
  isDemoSnapshot?: boolean;
}

const utcDateFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: 'UTC',
  year: 'numeric',
  month: 'short',
  day: 'numeric',
});

export function BreakoutDates({
  evaluationCutoff,
  latestSourceGameAt,
  isDemoSnapshot,
}: BreakoutDatesProps) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
      {isDemoSnapshot ? <p className="font-semibold">Historical demo snapshot</p> : null}
      <p>Evaluation cutoff <UtcDate value={evaluationCutoff} /></p>
      {latestSourceGameAt !== undefined ? (
        <p>Latest stored game <UtcDate value={latestSourceGameAt} /></p>
      ) : null}
    </div>
  );
}

function UtcDate({ value }: { value: string | null }) {
  if (!value) return 'unavailable';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'unavailable';

  return (
    <time dateTime={date.toISOString().slice(0, 10)}>
      {utcDateFormat.format(date)} UTC
    </time>
  );
}
