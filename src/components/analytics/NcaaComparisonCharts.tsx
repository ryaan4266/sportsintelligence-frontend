import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { NcaaComparisonPlayer } from '../../types/ncaa';
import { formatDecimal } from '../../utils/formatters';
import { formatNcaaSeasonLabel } from '../../utils/ncaaComparisons';
import { UnavailableState } from '../status/RequestStates';

export const NCAA_COMPARISON_COLOURS = ['#0891b2', '#7c3aed', '#d97706'] as const;

const productionMetrics = [
  ['Points', 'points'],
  ['Rebounds', 'rebounds'],
  ['Assists', 'assists'],
  ['Steals', 'steals'],
  ['Blocks', 'blocks'],
  ['Turnovers', 'turnovers'],
] as const;

interface NcaaComparisonChartProps {
  players: NcaaComparisonPlayer[];
}

export function NcaaProductionComparisonChart({
  players,
}: NcaaComparisonChartProps) {
  const data = productionMetrics.map(([metric, field]) => {
    const row: Record<string, string | number | undefined> = { metric };
    players.forEach((player, index) => {
      row[`player${index}`] = player.per_40?.[field] ?? undefined;
    });
    return row;
  });
  const hasValues = data.some((row) =>
    players.some((_, index) => typeof row[`player${index}`] === 'number'),
  );

  if (!hasValues) {
    return (
      <UnavailableState description="No per-40 values are available to chart. Missing values are not plotted as zero." />
    );
  }

  return (
    <div
      className="h-80 w-full"
      role="img"
      aria-label="Grouped bar chart comparing available per-40 statistics. Missing values are omitted."
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 12, right: 8, bottom: 8, left: -16 }}>
          <CartesianGrid stroke="#e2e8f0" strokeDasharray="4 4" vertical={false} />
          <XAxis
            dataKey="metric"
            tick={{ fill: '#64748b', fontSize: 11 }}
            tickLine={false}
            axisLine={{ stroke: '#cbd5e1' }}
          />
          <YAxis
            tick={{ fill: '#64748b', fontSize: 11 }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            formatter={(value) =>
              typeof value === 'number' ? formatDecimal(value, 1) : 'Unavailable'
            }
            contentStyle={{
              borderColor: '#e2e8f0',
              borderRadius: '8px',
              boxShadow: '0 10px 20px rgb(15 23 42 / 0.08)',
            }}
          />
          <Legend wrapperStyle={{ fontSize: '12px' }} />
          {players.map((player, index) => (
            <Bar
              key={`${player.athlete_id}:${player.season}`}
              dataKey={`player${index}`}
              name={`${player.display_name} · ${formatNcaaSeasonLabel(player.season)}`}
              fill={NCAA_COMPARISON_COLOURS[index]}
              radius={[3, 3, 0, 0]}
              isAnimationActive={false}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function NcaaComponentComparisonChart({
  players,
}: NcaaComparisonChartProps) {
  const componentKeys = Array.from(
    new Set(players.flatMap((player) => player.components.map(({ key }) => key))),
  );
  const data = componentKeys.map((componentKey) => {
    const firstComponent = players
      .flatMap((player) => player.components)
      .find(({ key }) => key === componentKey);
    const row: Record<string, string | number | undefined> = {
      component: firstComponent?.label ?? componentKey,
    };
    players.forEach((player, index) => {
      const component = player.components.find(({ key }) => key === componentKey);
      row[`player${index}`] =
        component?.effective_percentile === null ||
        component?.effective_percentile === undefined
          ? undefined
          : component.effective_percentile * 100;
    });
    return row;
  });
  const hasValues = data.some((row) =>
    players.some((_, index) => typeof row[`player${index}`] === 'number'),
  );

  if (!hasValues) {
    return (
      <UnavailableState description="No scoring-component percentiles are available to chart. Missing values are not plotted as zero." />
    );
  }

  return (
    <div
      className="w-full"
      style={{ height: Math.max(320, data.length * 52) }}
      role="img"
      aria-label="Horizontal bar chart comparing available season-relative component percentiles. Missing values are omitted."
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 12, right: 18, bottom: 8, left: 36 }}
        >
          <CartesianGrid stroke="#e2e8f0" strokeDasharray="4 4" horizontal={false} />
          <XAxis
            type="number"
            domain={[0, 100]}
            tickFormatter={(value) => `${value}%`}
            tick={{ fill: '#64748b', fontSize: 11 }}
            tickLine={false}
            axisLine={{ stroke: '#cbd5e1' }}
          />
          <YAxis
            type="category"
            dataKey="component"
            width={112}
            tick={{ fill: '#475569', fontSize: 11 }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            formatter={(value) =>
              typeof value === 'number' ? `${formatDecimal(value, 1)}%` : 'Unavailable'
            }
            contentStyle={{
              borderColor: '#e2e8f0',
              borderRadius: '8px',
              boxShadow: '0 10px 20px rgb(15 23 42 / 0.08)',
            }}
          />
          <Legend wrapperStyle={{ fontSize: '12px' }} />
          {players.map((player, index) => (
            <Bar
              key={`${player.athlete_id}:${player.season}`}
              dataKey={`player${index}`}
              name={`${player.display_name} · ${formatNcaaSeasonLabel(player.season)}`}
              fill={NCAA_COMPARISON_COLOURS[index]}
              radius={[0, 3, 3, 0]}
              isAnimationActive={false}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
