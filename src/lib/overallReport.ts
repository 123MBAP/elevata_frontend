import { buildFormalReport, formalDate, money } from './formalReport';
import { FIRST_REPORT_YEAR, formatQuantity, type OverallRow } from './reportPeriod';

/** `from` / `to` are YYYY-MM-DD; empty means no limit on that side. */
export function downloadOverallReport(input: { businessName: string; businessType?: string; from: string; to: string; rows: OverallRow[] }) {
  const { businessName, rows } = input;
  const from = input.from ? new Date(`${input.from}T00:00:00`) : new Date(FIRST_REPORT_YEAR, 0, 1);
  const to = input.to ? new Date(`${input.to}T00:00:00`) : new Date();
  const periodText = input.from && input.from === input.to ? formalDate(from) : `${formalDate(from)} to ${formalDate(to)}`;
  buildFormalReport({
    title: 'Overall report',
    businessName,
    businessType: input.businessType,
    periodFrom: from,
    periodTo: to,
    introduction: [`This report shows the quantity and amount of each activity of ${businessName} for ${periodText}.`],
    statement: [],
    schedules: [],
    entries: {
      title: 'Overall table',
      head: ['Activity', 'Quantity', 'Amount (FRW)'],
      body: rows.map((r) => [r.label, formatQuantity(r), money(r.amount)]),
      numeric: [1, 2],
      widths: { 1: 45, 2: 45 },
      fontSize: 9.5
    },
    notes: [
      `Basis of preparation. This report has been prepared from the activities recorded by ${businessName} on the Elevata platform. It has not been audited.`,
      `Stock. Shows what is in stock on the date of issue, at cost. It does not change with the period.`,
      'Client projects. Counted by start date; the amount is the agreed contract value.',
      'Currency. All amounts are in Rwandan Francs (FRW), rounded to the nearest franc. A dash means no amount.'
    ]
  }).save(`overall-report-${input.from || input.to ? [input.from || 'start', input.to || 'today'].join('-to-') : 'all-years'}.pdf`);
}
