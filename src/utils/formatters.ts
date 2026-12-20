export function formatDate(value: string): string {
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'long',
  }).format(new Date(value));
}

export function formatDecimal(value: number, maximumFractionDigits = 1): string {
  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits,
  }).format(value);
}

export function formatPercentage(value: number): string {
  const normalizedValue = value > 1 ? value / 100 : value;

  return new Intl.NumberFormat('en-US', {
    style: 'percent',
    maximumFractionDigits: 1,
  }).format(normalizedValue);
}

export function formatStatValue(value: number | null | undefined): string {
  return typeof value === 'number' && Number.isFinite(value) ? formatDecimal(value) : '-';
}
