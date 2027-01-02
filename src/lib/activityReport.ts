import { buildFormalReport, formalDate, money } from './formalReport';
import { FIRST_REPORT_YEAR, type ReportPeriod } from './reportPeriod';

export type ActivityReportRow = {
  time: number;
  title: string;
  party: string;
  payment: string;
  status: string;
  /** Signed only when the report holds money both in and out. */
  amount: number;
  extraCost: number;
};

export function downloadActivityReport(input: {
  /** e.g. "Sales" */
  name: string;
  businessName: string;
  businessType?: string;
  period: ReportPeriod;
  rows: ActivityReportRow[];
  order: 'newest' | 'oldest';
  showExtraCosts: boolean;
  signed: boolean;
  filters: string[];
}) {
  const { name, businessName, period, rows } = input;
  const { year, month, day } = period;
  const title = `${name} report`;

  let from: Date;
  let to: Date;
  if (year === 'all') {
    const times = rows.map((r) => r.time).filter(Boolean);
    from = new Date(times.reduce((a, b) => Math.min(a, b), new Date(FIRST_REPORT_YEAR, 0, 1).getTime()));
    to = new Date(times.reduce((a, b) => Math.max(a, b), Date.now()));
  } else {
    from = new Date(year, month === 'all' ? 0 : month, day === 'all' ? 1 : day);
    to = day !== 'all' ? from : month !== 'all' ? new Date(year, month + 1, 0) : new Date(year, 11, 31);
  }
  const periodText = day !== 'all' ? formalDate(from) : `${formalDate(from)} to ${formalDate(to)}`;

  const total = rows.reduce((sum, r) => sum + r.amount, 0);
  const extra = rows.reduce((sum, r) => sum + r.extraCost, 0);
  const count = `${rows.length} ${rows.length === 1 ? 'record' : 'records'}`;
  const totalLabel = input.signed ? 'Net total' : 'Total';

  const doc = buildFormalReport({
    title,
    businessName,
    businessType: input.businessType,
    periodFrom: from,
    periodTo: to,
    introduction: [
      `This report covers ${name.toLowerCase()} recorded by ${businessName} for ${periodText}. It holds ${count} with a ${totalLabel.toLowerCase()} of FRW ${total ? money(total) : 0}.`
    ],
    statement: [],
    schedules: [],
    entries: {
      title: 'Records',
      caption: rows.length ? `${count}, ${input.order} first.${input.signed ? ' Money paid out is shown in brackets.' : ''}` : undefined,
      head: ['Date', 'Description', 'Party', 'Payment', 'Status', 'Amount (FRW)', ...(input.showExtraCosts ? ['Total cost (FRW)'] : [])],
      body: rows.map((r) => [
        r.time ? new Date(r.time).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '-',
        r.title,
        r.party || '-',
        r.payment || '-',
        r.status,
        money(r.amount),
        ...(input.showExtraCosts ? [money(r.amount + r.extraCost)] : [])
      ]),
      numeric: input.showExtraCosts ? [5, 6] : [5],
      widths: { 0: 21, 2: 27, 3: 25, 4: 21, 5: 24, 6: 24 },
      foot: [totalLabel, '', '', '', '', money(total), ...(input.showExtraCosts ? [money(total + extra)] : [])]
    },
    notes: [
      `Basis of preparation. This report has been prepared from the activities recorded by ${businessName} on the Elevata platform. It has not been audited.`,
      'Currency. All amounts are in Rwandan Francs (FRW), rounded to the nearest franc. A dash means no amount.',
      ...(input.showExtraCosts ? ['Total cost. The purchase amount plus extra costs linked to it, such as transport and loading.'] : []),
      ...(input.filters.length ? [`Filters applied. ${input.filters.join('; ')}.`] : [])
    ]
  });

  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp =
    year === 'all' ? 'all-years' : [String(year), month === 'all' ? '' : pad(month + 1), day === 'all' ? '' : pad(day)].filter(Boolean).join('-');
  doc.save(`${name.toLowerCase().replace(/\s+/g, '-')}-report-${stamp}.pdf`);
}
