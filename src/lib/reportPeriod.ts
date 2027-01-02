/** First year Elevata holds records for; the year list grows by itself from here. */
export const FIRST_REPORT_YEAR = 2026;

export type ReportPeriod = { year: number | 'all'; month: number | 'all'; day: number | 'all' };

export const reportYears = (now = new Date()) =>
  Array.from({ length: Math.max(now.getFullYear() - FIRST_REPORT_YEAR, 0) + 1 }, (_, i) => FIRST_REPORT_YEAR + i).reverse();

export const daysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();

export const inPeriod = (time: number, { year, month, day }: ReportPeriod) => {
  if (year === 'all') return true;
  if (!time) return false;
  const date = new Date(time);
  return (
    date.getFullYear() === year && (month === 'all' || date.getMonth() === month) && (day === 'all' || date.getDate() === day)
  );
};

/** A row of the overall report. */
export type OverallRow = { key: string; label: string; quantity: number; unit: string; amount: number };

export const formatQuantity = (row: Pick<OverallRow, 'quantity' | 'unit'>) =>
  `${row.quantity.toLocaleString('en-US', { maximumFractionDigits: 2 })} ${row.quantity === 1 ? row.unit : `${row.unit}s`}`;
