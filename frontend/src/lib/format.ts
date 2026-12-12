export const money = (value: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }).format(value || 0);

export const formatMonthLabel = (month: number, year: number) =>
  new Date(year, month - 1, 1).toLocaleString('en-IN', {
    month: 'long',
    year: 'numeric',
  });

export const currentMonthLabel = formatMonthLabel(
  new Date().getMonth() + 1,
  new Date().getFullYear(),
);

export const formatDateShort = (isoDate: string) =>
  new Date(`${isoDate}T00:00:00`).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

export const MONTH_OPTIONS = Array.from({ length: 12 }, (_, idx) => ({
  value: idx + 1,
  label: new Date(2026, idx, 1).toLocaleString('en-IN', { month: 'long' }),
}));

export const YEAR_OPTIONS = (() => {
  const current = new Date().getFullYear();
  return [current - 2, current - 1, current, current + 1];
})();

export function budgetTone(percent: number): 'danger' | 'warning' | '' {
  if (percent > 100) return 'danger';
  if (percent >= 80) return 'warning';
  return '';
}

export function budgetStatusLabel(percent: number): string {
  if (percent > 100) return 'Exceeded';
  if (percent >= 80) return 'Near limit';
  return 'On track';
}
