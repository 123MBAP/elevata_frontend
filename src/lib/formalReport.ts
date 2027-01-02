import { jsPDF } from 'jspdf';
import autoTable, { type CellHookData, type RowInput } from 'jspdf-autotable';

/**
 * Formal PDF report layout (A4 portrait) shared by the report exports.
 *
 * Page 1 opens with a letterhead, the report title and a details block, followed by
 * numbered sections: introduction, the statement, supporting schedules, the schedule
 * of entries and the notes. Every page carries a running header (from page 2) and a
 * footer with the page number.
 */

type RGB = [number, number, number];

const INK: RGB = [15, 23, 42];
const TEXT: RGB = [51, 65, 85];
const MUTED: RGB = [100, 116, 139];
const RULE: RGB = [203, 213, 225];
const BRAND: RGB = [24, 111, 159];
const STRIPE: RGB = [248, 250, 252];

const PAGE_W = 210;
const PAGE_H = 297;
const MARGIN_X = 20;
const CONTENT_W = PAGE_W - MARGIN_X * 2;
const BODY_TOP = 26; // first content line on pages after the first
const BODY_BOTTOM = PAGE_H - 22;

export type ReportStatementLine = { label: string; amount: number; strong?: boolean; indent?: boolean };

export type ReportTable = {
  title: string;
  /** Short sentence printed under the sub-heading. */
  caption?: string;
  head: string[];
  body: string[][];
  /** Column indexes holding amounts or counts (right aligned). */
  numeric: number[];
  /** Fixed widths in mm; the other columns share what is left. */
  widths?: Record<number, number>;
  /** Totals row printed under the table. */
  foot?: string[];
  fontSize?: number;
  /** Printed instead of the table when the body is empty. */
  emptyText?: string;
};

export type FormalReportInput = {
  title: string;
  businessName: string;
  businessType?: string;
  periodFrom: Date;
  periodTo: Date;
  introduction: string[];
  statementTitle?: string;
  statement: ReportStatementLine[];
  schedules: ReportTable[];
  entries: ReportTable;
  notes: string[];
};

/** Accounting format: thousands separators, negatives in brackets, zero as a dash. */
export const money = (value: number) => {
  const rounded = Math.round(value);
  if (rounded === 0) return '-';
  const text = Math.abs(rounded).toLocaleString('en-US');
  return rounded < 0 ? `(${text})` : text;
};

export const formalDate = (date: Date) =>
  date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

type DocWithTable = jsPDF & { lastAutoTable?: { finalY: number } };

export function buildFormalReport(input: FormalReportInput): jsPDF {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' }) as DocWithTable;
  let y = 0;
  let section = 0;

  // A one-day report names the day once.
  const oneDay = input.periodFrom.toDateString() === input.periodTo.toDateString();
  const periodText = oneDay ? formalDate(input.periodFrom) : `${formalDate(input.periodFrom)} to ${formalDate(input.periodTo)}`;

  const setText = (font: 'helvetica' | 'times', style: 'normal' | 'bold' | 'italic', size: number, color: RGB) => {
    doc.setFont(font, style);
    doc.setFontSize(size);
    doc.setTextColor(...color);
  };
  const rule = (yPos: number, color: RGB = RULE, width = 0.2, x1 = MARGIN_X, x2 = PAGE_W - MARGIN_X) => {
    doc.setDrawColor(...color);
    doc.setLineWidth(width);
    doc.line(x1, yPos, x2, yPos);
  };
  const ensureSpace = (needed: number) => {
    if (y + needed > BODY_BOTTOM) {
      doc.addPage();
      y = BODY_TOP;
    }
  };
  const afterTable = (gap = 8) => {
    y = (doc.lastAutoTable?.finalY ?? y) + gap;
  };

  const heading = (title: string) => {
    section += 1;
    ensureSpace(24);
    y += 2;
    setText('helvetica', 'bold', 12, INK);
    doc.text(`${section}.  ${title}`, MARGIN_X, y);
    y += 2.4;
    rule(y, INK, 0.35);
    y += 6.5;
  };
  const subheading = (title: string) => {
    ensureSpace(20);
    setText('helvetica', 'bold', 10, BRAND);
    doc.text(title, MARGIN_X, y);
    y += 5.5;
  };
  const paragraph = (text: string, opts: { size?: number; italic?: boolean; indent?: number; gap?: number } = {}) => {
    const size = opts.size ?? 10.5;
    const indent = opts.indent ?? 0;
    const lineH = size * 0.5;
    setText('times', opts.italic ? 'italic' : 'normal', size, TEXT);
    const lines: string[] = doc.splitTextToSize(text, CONTENT_W - indent);
    lines.forEach((line) => {
      ensureSpace(lineH);
      doc.text(line, MARGIN_X + indent, y);
      y += lineH;
    });
    y += opts.gap ?? 3;
  };

  // ---------- Letterhead and title block (page 1) ----------
  doc.setFillColor(...BRAND);
  doc.rect(0, 0, PAGE_W, 3, 'F');
  setText('helvetica', 'bold', 13, BRAND);
  doc.text('ELEVATA', MARGIN_X, 17);
  setText('helvetica', 'normal', 7.5, MUTED);
  doc.text('FINANCIAL REPORT', PAGE_W - MARGIN_X, 13.5, { align: 'right', charSpace: 0.6 });
  doc.text(`Issued ${formalDate(new Date())}`, PAGE_W - MARGIN_X, 17.5, { align: 'right' });
  rule(21, INK, 0.5);

  setText('helvetica', 'bold', 20, INK);
  const titleLines: string[] = doc.splitTextToSize(input.title, CONTENT_W);
  doc.text(titleLines, MARGIN_X, 36);
  y = 36 + (titleLines.length - 1) * 8 + 8;
  setText('times', 'normal', 13, TEXT);
  doc.text(input.businessName, MARGIN_X, y);
  y += 5.5;
  setText('times', 'italic', 10.5, MUTED);
  doc.text(`For ${oneDay ? '' : 'the period '}${periodText}`, MARGIN_X, y);
  y += 8;

  autoTable(doc, {
    startY: y,
    margin: { left: MARGIN_X, right: MARGIN_X },
    theme: 'plain',
    body: [
      ['Reporting entity', input.businessName],
      ...(input.businessType ? [['Nature of business', input.businessType]] : []),
      ['Reporting period', periodText],
      ['Date of issue', formalDate(new Date())],
      ['Reporting currency', 'Rwandan Franc (FRW)'],
      ['Basis of preparation', 'Management accounts prepared from recorded activities (unaudited)']
    ],
    styles: { font: 'times', fontSize: 10, textColor: INK, cellPadding: { top: 2.2, bottom: 2.2, left: 3, right: 3 } },
    columnStyles: {
      0: { cellWidth: 48, font: 'helvetica', fontStyle: 'bold', fontSize: 8, textColor: MUTED, fillColor: STRIPE }
    },
    didDrawCell: (data) => {
      doc.setDrawColor(...RULE);
      doc.setLineWidth(0.2);
      doc.line(data.cell.x, data.cell.y + data.cell.height, data.cell.x + data.cell.width, data.cell.y + data.cell.height);
      if (data.row.index === 0) doc.line(data.cell.x, data.cell.y, data.cell.x + data.cell.width, data.cell.y);
    }
  });
  afterTable(12);

  // ---------- 1. Introduction ----------
  heading('Introduction');
  input.introduction.forEach((text) => paragraph(text));
  y += 3;

  // ---------- 2. Statement ----------
  if (input.statement.length) {
    heading(input.statementTitle || input.title);
    const lastStrong = input.statement.map((l) => !!l.strong).lastIndexOf(true);
    autoTable(doc, {
      startY: y,
      margin: { left: MARGIN_X, right: MARGIN_X, top: BODY_TOP },
      theme: 'plain',
      head: [['', 'FRW']],
      body: input.statement.map((l) => [l.label, money(l.amount)]),
      styles: { font: 'times', fontSize: 10.5, textColor: TEXT, cellPadding: { top: 1.8, bottom: 1.8, left: 2, right: 2 } },
      headStyles: { font: 'helvetica', fontStyle: 'bold', fontSize: 8, textColor: MUTED, halign: 'right' },
      columnStyles: { 1: { cellWidth: 42, halign: 'right' } },
      didParseCell: (data) => {
        if (data.section !== 'body') return;
        const line = input.statement[data.row.index];
        if (line.strong) {
          data.cell.styles.fontStyle = 'bold';
          data.cell.styles.textColor = INK;
          data.cell.styles.cellPadding = { top: 2.6, bottom: 2.6, left: 2, right: 2 };
        }
        if (line.indent && data.column.index === 0) data.cell.styles.cellPadding = { top: 1.8, bottom: 1.8, left: 9, right: 2 };
      },
      didDrawCell: (data: CellHookData) => {
        const { cell } = data;
        if (data.section === 'head' && data.column.index === 1) {
          doc.setDrawColor(...INK);
          doc.setLineWidth(0.3);
          doc.line(cell.x + 4, cell.y + cell.height, cell.x + cell.width, cell.y + cell.height);
        }
        if (data.section !== 'body' || data.column.index !== 1) return;
        const line = input.statement[data.row.index];
        if (!line.strong) return;
        // Accounting rules: a single line above each subtotal, a double line under the final total.
        doc.setDrawColor(...INK);
        doc.setLineWidth(0.25);
        doc.line(cell.x + 4, cell.y + 0.4, cell.x + cell.width, cell.y + 0.4);
        if (data.row.index === lastStrong) {
          doc.line(cell.x + 4, cell.y + cell.height - 0.9, cell.x + cell.width, cell.y + cell.height - 0.9);
          doc.line(cell.x + 4, cell.y + cell.height - 0.2, cell.x + cell.width, cell.y + cell.height - 0.2);
        }
      }
    });
    afterTable(10);
  }

  // ---------- Data tables ----------
  const dataTable = (table: ReportTable) => {
    if (table.caption) paragraph(table.caption, { size: 9.5, italic: true, gap: 2 });
    if (!table.body.length) {
      paragraph(table.emptyText || 'No entries were recorded for this period.', { italic: true });
      return;
    }
    const fontSize = table.fontSize ?? 7.8;
    const columnStyles: Record<number, { cellWidth?: number; halign?: 'right' }> = {};
    table.head.forEach((_, i) => {
      columnStyles[i] = {
        ...(table.widths?.[i] ? { cellWidth: table.widths[i] } : {}),
        ...(table.numeric.includes(i) ? { halign: 'right' as const } : {})
      };
    });
    ensureSpace(30);
    autoTable(doc, {
      startY: y,
      margin: { left: MARGIN_X, right: MARGIN_X, top: BODY_TOP, bottom: PAGE_H - BODY_BOTTOM + 4 },
      theme: 'striped',
      head: [table.head],
      body: table.body as RowInput[],
      foot: table.foot ? [table.foot] : undefined,
      showHead: 'everyPage',
      showFoot: 'lastPage',
      rowPageBreak: 'avoid',
      styles: {
        font: 'helvetica',
        fontSize,
        textColor: TEXT,
        cellPadding: { top: 1.8, bottom: 1.8, left: 2, right: 2 },
        lineColor: RULE,
        lineWidth: 0,
        overflow: 'linebreak',
        valign: 'top'
      },
      headStyles: { fillColor: BRAND, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: fontSize - 0.3, valign: 'bottom' },
      footStyles: { fillColor: [255, 255, 255], textColor: INK, fontStyle: 'bold' },
      alternateRowStyles: { fillColor: STRIPE },
      columnStyles,
      didParseCell: (data) => {
        if (data.section !== 'body' && table.numeric.includes(data.column.index)) data.cell.styles.halign = 'right';
      },
      didDrawCell: (data) => {
        const { cell } = data;
        doc.setLineWidth(data.section === 'foot' ? 0.35 : 0.15);
        doc.setDrawColor(...(data.section === 'foot' ? INK : RULE));
        if (data.section === 'body') doc.line(cell.x, cell.y + cell.height, cell.x + cell.width, cell.y + cell.height);
        if (data.section === 'foot') {
          doc.line(cell.x, cell.y, cell.x + cell.width, cell.y);
          doc.line(cell.x, cell.y + cell.height, cell.x + cell.width, cell.y + cell.height);
        }
      }
    });
    afterTable(10);
  };

  if (input.schedules.length) {
    heading(input.schedules.length > 1 ? 'Supporting schedules' : 'Supporting schedule');
    input.schedules.forEach((table, i) => {
      subheading(`${section}.${i + 1}  ${table.title}`);
      dataTable(table);
    });
  }

  heading(input.entries.title);
  dataTable(input.entries);

  // ---------- Notes ----------
  heading('Notes to the report');
  input.notes.forEach((note, i) => {
    ensureSpace(10);
    setText('times', 'bold', 10, INK);
    doc.text(`${i + 1}.`, MARGIN_X, y);
    paragraph(note, { size: 10, indent: 7, gap: 2.5 });
  });

  // ---------- Running header and footer on every page ----------
  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page);
    if (page > 1) {
      setText('helvetica', 'bold', 8, BRAND);
      doc.text('ELEVATA', MARGIN_X, 13);
      setText('helvetica', 'normal', 8, MUTED);
      doc.text(`${input.businessName}  |  ${input.title}`, PAGE_W - MARGIN_X, 13, { align: 'right' });
      rule(15.5, RULE, 0.3);
    }
    rule(PAGE_H - 14, RULE, 0.3);
    setText('helvetica', 'normal', 7.5, MUTED);
    doc.text('Unaudited management report prepared from activities recorded on Elevata.', MARGIN_X, PAGE_H - 9.5);
    doc.text(`Page ${page} of ${pages}`, PAGE_W - MARGIN_X, PAGE_H - 9.5, { align: 'right' });
  }
  doc.setPage(pages);
  return doc;
}
