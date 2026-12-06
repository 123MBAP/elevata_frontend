import * as React from 'react';
import { AnimatePresence, motion, useInView, useReducedMotion } from 'framer-motion';
import {
  BadgeCheck, Bell, Calculator, CalendarDays, Cog, Landmark, Pause, Play, RotateCcw, Store, Target, TrendingUp,
} from 'lucide-react';
import { cn } from '../../../lib/utils';

/*
 * Infographic animation of the matching engine, drawn as one SVG scene.
 * Every frame is computed from a single clock (`t`, in ms), so it plays smoothly,
 * pauses, scrubs and replays exactly like a video. Names and figures are examples.
 */

const TOTAL = 12500;
const C = {
  brand: '#2998d6', brandStrong: '#186f9f', brandSoft: '#e8f4fb', ink: '#0f172a', body: '#475569', muted: '#94a3b8',
  line: '#e2e8f0', surface: '#f8fafc', success: '#059669', successSoft: '#ecfdf5', white: '#ffffff',
};

type ScenarioId = 'lender' | 'msme';
const SCENARIOS: { id: ScenarioId; label: string; caption: string }[] = [
  { id: 'lender', label: 'A lender publishes a loan', caption: 'An institution publishes an opportunity; the engine analyses every MSME and recommends it where it fits.' },
  { id: 'msme', label: 'An MSME records daily', caption: 'Each day of records feeds the engine; as readiness grows, the right loans are recommended.' },
];

// ---------------- data (examples) ----------------
const MSMES = [
  { name: 'Mukamana Grocery', short: 'Mukamana', sector: 'Retail', score: 88, ok: true },
  { name: 'Kalisa Hardware', short: 'Kalisa', sector: 'Retail', score: 81, ok: true },
  { name: 'Uwase Tailoring', short: 'Uwase', sector: 'Services', score: 76, ok: true },
  { name: 'Habimana Transport', short: 'Habimana', sector: 'Sector not covered', score: 44, ok: false },
  { name: 'Nshuti Agro Supplies', short: 'Nshuti', sector: 'Agri-trade', score: 72, ok: true },
  { name: 'Gasana Bakery', short: 'Gasana', sector: 'Too few records', score: 51, ok: false },
  { name: 'Iradukunda Salon', short: 'Iradukunda', sector: 'Services', score: 69, ok: true },
];
const CALLOUTS = [
  { icon: Target, title: 'Sector fit', value: '5 of 7 sectors' },
  { icon: TrendingUp, title: 'Revenue trend', value: '+12% average' },
  { icon: Calculator, title: 'Repayment capacity', value: '410k RWF / month' },
  { icon: CalendarDays, title: 'Record history', value: '90 days checked' },
];
const DAYS = [
  { sales: 142000, profit: 54000, score: 41 },
  { sales: 158000, profit: 67000, score: 52 },
  { sales: 151000, profit: 67000, score: 60 },
  { sales: 176000, profit: 79000, score: 67 },
  { sales: 169000, profit: 79000, score: 73 },
  { sales: 188000, profit: 89000, score: 79 },
  { sales: 204000, profit: 102000, score: 86 },
];
const OPPS = [
  { name: 'Stock financing', short: 'Stock', lender: 'Horizon SME Bank', needs: 65 },
  { name: 'Working capital loan', short: 'Working capital', lender: 'Lakeview Microfinance', needs: 80 },
  { name: 'Equipment lease', short: 'Equipment', lender: 'Hillside SACCO', needs: 90 },
];

const T1 = { fly: 2000, flyDur: 900, analyse: 3200, calloutGap: 600, results: 6300, resultGap: 380, lineDur: 450, summary: 9400 };
const T2 = { firstDay: 500, dayGap: 1250, flyDur: 800, notify: 9700 };

/** The three beats of each scenario, shown as a stepper above the scene. */
const STEPS: Record<ScenarioId, { title: string; text: string; start: number }[]> = {
  lender: [
    { title: 'Lender publishes', text: 'A financial institution posts a loan opportunity.', start: 0 },
    { title: 'Engine analyses', text: 'Sector, revenue, capacity and records are checked.', start: T1.fly + T1.flyDur },
    { title: 'MSMEs matched', text: 'The loan is recommended where it fits.', start: T1.results },
  ],
  msme: [
    { title: 'MSME records daily', text: 'Sales and costs are logged every day.', start: 0 },
    { title: 'Engine updates readiness', text: 'Each record refines the loan readiness score.', start: T2.firstDay + T2.flyDur },
    { title: 'Loans recommended', text: 'Opportunities unlock as readiness grows.', start: 5500 },
  ],
};

// ---------------- geometry helpers ----------------
type Pt = { x: number; y: number };
const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
const seg = (t: number, start: number, dur: number) => clamp01((t - start) / dur);
const ease = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
type Curve = [Pt, Pt, Pt, Pt];
const curve = (a: Pt, b: Pt, horizontal: boolean): Curve =>
  horizontal
    ? [a, { x: (a.x + b.x) / 2, y: a.y }, { x: (a.x + b.x) / 2, y: b.y }, b]
    : [a, { x: a.x, y: (a.y + b.y) / 2 }, { x: b.x, y: (a.y + b.y) / 2 }, b];
const at = ([p0, p1, p2, p3]: Curve, u: number): Pt => {
  const m = 1 - u;
  return {
    x: m * m * m * p0.x + 3 * m * m * u * p1.x + 3 * m * u * u * p2.x + u * u * u * p3.x,
    y: m * m * m * p0.y + 3 * m * m * u * p1.y + 3 * m * u * u * p2.y + u * u * u * p3.y,
  };
};
const d = ([a, b, c, e]: Curve) => `M${a.x} ${a.y} C${b.x} ${b.y} ${c.x} ${c.y} ${e.x} ${e.y}`;
const towards = (from: Pt, to: Pt, dist: number): Pt => {
  const dx = to.x - from.x, dy = to.y - from.y, len = Math.hypot(dx, dy) || 1;
  return { x: from.x + (dx / len) * dist, y: from.y + (dy / len) * dist };
};

interface Layout {
  vw: number; vh: number; horizontal: boolean;
  left: Pt; doc: Pt; calendar: Pt; engine: Pt; r: number;
  msmes: Pt[]; opps: Pt[]; callouts: Pt[]; calloutW: number;
  summary: Pt; spark: Pt; notify: Pt;
}
const WIDE: Layout = {
  vw: 1000, vh: 520, horizontal: true,
  left: { x: 150, y: 310 }, doc: { x: 150, y: 125 }, calendar: { x: 150, y: 130 },
  engine: { x: 490, y: 260 }, r: 74,
  msmes: MSMES.map((_, i) => ({ x: 785, y: 52 + i * 69 })),
  opps: [{ x: 810, y: 170 }, { x: 810, y: 290 }, { x: 810, y: 410 }],
  callouts: [{ x: 320, y: 120 }, { x: 660, y: 120 }, { x: 320, y: 400 }, { x: 660, y: 400 }], calloutW: 160,
  summary: { x: 490, y: 452 }, spark: { x: 490, y: 420 }, notify: { x: 820, y: 112 },
};
const TALL: Layout = {
  vw: 400, vh: 860, horizontal: false,
  left: { x: 200, y: 170 }, doc: { x: 200, y: 58 }, calendar: { x: 200, y: 52 },
  engine: { x: 200, y: 450 }, r: 64,
  msmes: [
    { x: 56, y: 680 }, { x: 152, y: 680 }, { x: 248, y: 680 }, { x: 344, y: 680 },
    { x: 104, y: 790 }, { x: 200, y: 790 }, { x: 296, y: 790 },
  ],
  opps: [{ x: 72, y: 705 }, { x: 200, y: 705 }, { x: 328, y: 705 }],
  callouts: [{ x: 90, y: 318 }, { x: 310, y: 318 }, { x: 90, y: 562 }, { x: 310, y: 562 }], calloutW: 150,
  summary: { x: 200, y: 578 }, spark: { x: 200, y: 600 }, notify: { x: 200, y: 625 },
};

// ---------------- drawing pieces ----------------
function Draw({ c, p, color = C.brand, width = 2, dashed = false }: { c: Curve; p: number; color?: string; width?: number; dashed?: boolean }) {
  if (p <= 0) return null;
  if (dashed) return <path d={d(c)} fill="none" stroke={color} strokeWidth={width} strokeDasharray="4 6" opacity={p} />;
  return <path d={d(c)} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} />;
}

function Bank({ x, y }: Pt) {
  return (
    <g>
      <ellipse cx={x} cy={y + 52} rx={78} ry={8} fill={C.line} />
      <polygon points={`${x - 66},${y - 26} ${x},${y - 64} ${x + 66},${y - 26}`} fill={C.brandStrong} />
      <rect x={x - 62} y={y - 26} width={124} height={10} fill={C.brand} />
      {[-45, -15, 15, 45].map((dx) => <rect key={dx} x={x + dx - 7} y={y - 14} width={14} height={50} fill={C.brandSoft} stroke={C.brandStrong} strokeWidth={1.5} />)}
      <rect x={x - 70} y={y + 36} width={140} height={12} fill={C.brandStrong} />
      <circle cx={x} cy={y - 42} r={6} fill={C.white} />
    </g>
  );
}

function Shop({ x, y }: Pt) {
  const stripes = 6, w = 130;
  return (
    <g>
      <ellipse cx={x} cy={y + 52} rx={80} ry={8} fill={C.line} />
      <rect x={x - 58} y={y - 22} width={116} height={70} fill={C.white} stroke={C.ink} strokeWidth={1.5} />
      {Array.from({ length: stripes }, (_, i) => (
        <path
          key={i}
          d={`M${x - w / 2 + (i * w) / stripes} ${y - 46} h${w / stripes} l4 24 a${w / stripes / 2 + 2} 8 0 0 1 ${-(w / stripes + 8)} 0 z`}
          fill={i % 2 ? C.white : C.brand}
          stroke={C.brandStrong}
          strokeWidth={1}
        />
      ))}
      <rect x={x - 46} y={y - 6} width={46} height={30} fill={C.brandSoft} stroke={C.brandStrong} strokeWidth={1.2} />
      <rect x={x + 10} y={y - 6} width={34} height={54} fill={C.brandStrong} />
      <circle cx={x + 38} cy={y + 22} r={2} fill={C.white} />
    </g>
  );
}

function Label({ x, y, title, sub, anchor = 'middle' }: Pt & { title: string; sub?: string; anchor?: 'start' | 'middle' | 'end' }) {
  return (
    <g>
      <text x={x} y={y} textAnchor={anchor} fontSize={14} fontWeight={700} fill={C.ink} fontFamily="'Plus Jakarta Sans', sans-serif">{title}</text>
      {sub && <text x={x} y={y + 17} textAnchor={anchor} fontSize={11.5} fill={C.body}>{sub}</text>}
    </g>
  );
}

/** Rounded pill with text, centred on (x, y). */
function Pill({ x, y, text, fill, color, w }: Pt & { text: string; fill: string; color: string; w: number }) {
  return (
    <g>
      <rect x={x - w / 2} y={y - 13} width={w} height={26} rx={13} fill={fill} />
      <text x={x} y={y + 4.5} textAnchor="middle" fontSize={12.5} fontWeight={700} fill={color}>{text}</text>
    </g>
  );
}

function Engine({ L, t, working, progress, big, status }: { L: Layout; t: number; working: boolean; progress: number; big: string; status: string }) {
  const { x, y } = L.engine, r = L.r;
  const spin = working ? (t / 12) % 360 : 0;
  return (
    <g>
      <text x={x} y={y - r - 34} textAnchor="middle" fontSize={12} fontWeight={700} letterSpacing={1.5} fill={C.brand}>ELEVATA ENGINE</text>
      {/* progress ring */}
      <circle cx={x} cy={y} r={r + 16} fill="none" stroke={C.line} strokeWidth={6} />
      <circle
        cx={x} cy={y} r={r + 16} fill="none" stroke={C.brand} strokeWidth={6} strokeLinecap="round"
        pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - clamp01(progress)} transform={`rotate(-90 ${x} ${y})`}
      />
      {/* spinning dashed ring + orbiting data */}
      <circle cx={x} cy={y} r={r + 5} fill="none" stroke={C.brand} strokeOpacity={0.35} strokeWidth={1.5} strokeDasharray="3 7" transform={`rotate(${spin} ${x} ${y})`} />
      {working && [0, 1, 2].map((k) => {
        const a = t / 420 + (k * Math.PI * 2) / 3;
        return <circle key={k} cx={x + Math.cos(a) * (r + 5)} cy={y + Math.sin(a) * (r + 5)} r={3.5} fill={C.brand} />;
      })}
      <circle cx={x} cy={y} r={r} fill={C.ink} />
      <g transform={`rotate(${spin * 2} ${x} ${y - r + 24})`}>
        <Cog x={x - 10} y={y - r + 14} size={20} color={working ? C.brand : C.muted} />
      </g>
      <text x={x} y={y + 9} textAnchor="middle" fontSize={L.horizontal ? 30 : 26} fontWeight={800} fill={C.white} fontFamily="'Plus Jakarta Sans', sans-serif">{big}</text>
      <text x={x} y={y + 30} textAnchor="middle" fontSize={11} fill="#cbd5e1">{status}</text>
    </g>
  );
}

// ---------------- scenario 1 ----------------
function LenderScene({ L, t }: { L: Layout; t: number }) {
  const E = L.engine;
  const flyU = ease(seg(t, T1.fly, T1.flyDur));
  const docCurve = curve(L.doc, E, L.horizontal);
  const docAt = t < T1.fly ? L.doc : at(docCurve, flyU);
  const docScale = 1 - 0.7 * flyU;
  const docOpacity = t < T1.fly + T1.flyDur ? 1 : 0;
  const arrived = t >= T1.fly + T1.flyDur;
  const pulse = seg(t, T1.fly + T1.flyDur, 700);
  const analysing = t >= T1.analyse && t < T1.results;
  const analysedPct = Math.round(100 * seg(t, T1.analyse, T1.results - T1.analyse));
  const revealed = MSMES.filter((_, i) => t >= T1.results + i * T1.resultGap + T1.lineDur).length;
  const matched = MSMES.slice(0, revealed).filter((m) => m.ok).length;
  const done = t >= T1.summary;

  const big = done ? '5/7' : t >= T1.results ? `${matched}/7` : analysing ? `${analysedPct}%` : arrived ? 'New' : '...';
  const status = done ? 'MSMEs matched' : t >= T1.results ? 'Scoring MSMEs' : analysing ? 'Analysing data' : arrived ? 'Loan received' : 'Waiting';
  const progress = t < T1.analyse ? 0 : seg(t, T1.analyse, T1.summary - T1.analyse);
  const calloutsFade = 1 - seg(t, T1.results - 200, 400);

  return (
    <g>
      {/* lender */}
      <Bank {...L.left} />
      <Label x={L.left.x} y={L.left.y + 80} title="Horizon SME Bank" sub="Example lender" />

      {/* trail lender -> engine */}
      <Draw c={docCurve} p={seg(t, T1.fly, T1.flyDur)} color={C.brand} dashed />

      {/* loan document, written then flown to the engine */}
      <g opacity={docOpacity} transform={`translate(${docAt.x} ${docAt.y}) scale(${docScale})`}>
        <rect x={-74} y={-48} width={148} height={96} rx={8} fill={C.white} stroke={C.brand} strokeWidth={2} />
        <rect x={-74} y={-48} width={148} height={22} rx={8} fill={C.brand} />
        <rect x={-74} y={-34} width={148} height={8} fill={C.brand} />
        <text x={-64} y={-33} fontSize={11} fontWeight={700} fill={C.white}>NEW LOAN</text>
        {([
          ['Working capital', 300],
          ['Up to 5,000,000 RWF', 700],
          ['12 months · 14% a year', 1100],
        ] as const).map(([txt, start], i) => (
          <text key={txt} x={-64} y={-6 + i * 18} fontSize={11.5} fontWeight={i === 0 ? 700 : 500} fill={i === 0 ? C.ink : C.body} opacity={seg(t, start, 300)}>
            {txt}
          </text>
        ))}
        <g opacity={seg(t, 1600, 300)}>
          <circle cx={58} cy={30} r={11} fill={C.success} />
          <BadgeCheck x={50} y={22} size={16} color={C.white} />
        </g>
      </g>

      {/* arrival pulse */}
      {pulse > 0 && pulse < 1 && <circle cx={E.x} cy={E.y} r={L.r + 16 + pulse * 40} fill="none" stroke={C.brand} strokeWidth={3} opacity={1 - pulse} />}

      {/* analysis callouts */}
      {CALLOUTS.map((c, i) => {
        const p = seg(t, T1.analyse + i * T1.calloutGap, 350) * calloutsFade;
        if (p <= 0) return null;
        const pos = L.callouts[i];
        const anchor = towards(E, pos, L.r + 16);
        const w = L.calloutW, h = 46;
        const Icon = c.icon;
        const ready = t >= T1.analyse + i * T1.calloutGap + 500;
        return (
          <g key={c.title} opacity={p}>
            <line x1={anchor.x} y1={anchor.y} x2={pos.x} y2={pos.y} stroke={C.brand} strokeWidth={1.5} strokeDasharray="3 4" />
            <circle cx={anchor.x} cy={anchor.y} r={4} fill={C.brand} />
            <g transform={`translate(${pos.x} ${pos.y}) scale(${0.85 + 0.15 * p})`}>
              <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={10} fill={C.white} stroke={ready ? C.brand : C.line} strokeWidth={1.5} />
              <circle cx={-w / 2 + 22} cy={0} r={13} fill={C.brandSoft} />
              <Icon x={-w / 2 + 14} y={-8} size={16} color={C.brand} />
              <text x={-w / 2 + 42} y={-3} fontSize={11} fill={C.body}>{c.title}</text>
              <text x={-w / 2 + 42} y={13} fontSize={12.5} fontWeight={700} fill={C.ink}>{ready ? c.value : 'Calculating…'}</text>
            </g>
          </g>
        );
      })}

      {/* engine -> MSMEs */}
      {MSMES.map((m, i) => {
        const node = L.msmes[i];
        const start = T1.results + i * T1.resultGap;
        const p = ease(seg(t, start, T1.lineDur));
        const target = L.horizontal ? { x: node.x - 24, y: node.y } : { x: node.x, y: node.y - 24 };
        const from = towards(E, target, L.r + 16);
        const c = curve(from, target, L.horizontal);
        const shown = t >= start + T1.lineDur;
        const good = shown && m.ok;
        const lineColor = shown ? (m.ok ? C.success : C.line) : C.brand;
        const head = p > 0 && p < 1 ? at(c, p) : null;
        return (
          <g key={m.name}>
            <path d={d(c)} fill="none" stroke={C.line} strokeWidth={1.2} strokeDasharray="2 5" />
            <Draw c={c} p={p} color={lineColor} width={good ? 2.5 : 2} />
            {head && <circle cx={head.x} cy={head.y} r={4} fill={C.brand} />}
            <circle cx={node.x} cy={node.y} r={24} fill={good ? C.success : shown ? C.surface : C.white} stroke={good ? C.success : shown ? C.muted : C.line} strokeWidth={2} />
            {shown ? (
              <text x={node.x} y={node.y + 5} textAnchor="middle" fontSize={13} fontWeight={800} fill={good ? C.white : C.body}>{m.score}</text>
            ) : (
              <Store x={node.x - 10} y={node.y - 10} size={20} color={C.brand} />
            )}
            {L.horizontal ? (
              <g>
                <text x={node.x + 34} y={node.y - 2} fontSize={13} fontWeight={700} fill={C.ink}>{m.name}</text>
                <text x={node.x + 34} y={node.y + 15} fontSize={11.5} fill={good ? C.success : shown ? C.body : C.muted} fontWeight={shown ? 600 : 400}>
                  {good ? `Recommended · ${m.sector}` : shown ? `Not yet · ${m.sector}` : 'Waiting'}
                </text>
              </g>
            ) : (
              <g>
                <text x={node.x} y={node.y + 40} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={C.ink}>{m.short}</text>
                <text x={node.x} y={node.y + 55} textAnchor="middle" fontSize={10.5} fontWeight={600} fill={good ? C.success : C.muted}>{good ? 'Match' : shown ? 'Not yet' : ''}</text>
              </g>
            )}
          </g>
        );
      })}

      <Engine L={L} t={t} working={arrived && !done} progress={progress} big={big} status={status} />

      {done && (
        <g opacity={seg(t, T1.summary, 400)}>
          <Pill x={L.summary.x} y={L.summary.y} w={250} text="Recommended to 5 of 7 MSMEs" fill={C.successSoft} color={C.success} />
        </g>
      )}
    </g>
  );
}

// ---------------- scenario 2 ----------------
function readinessAt(t: number) {
  let value = 0;
  DAYS.forEach((day, i) => {
    const start = T2.firstDay + i * T2.dayGap + T2.flyDur;
    const prev = i === 0 ? 0 : DAYS[i - 1].score;
    if (t >= start) value = prev + (day.score - prev) * ease(seg(t, start, 500));
  });
  return value;
}

function MsmeScene({ L, t }: { L: Layout; t: number }) {
  const E = L.engine;
  const score = readinessAt(t);
  let day = -1;
  DAYS.forEach((_, i) => { if (t >= T2.firstDay + i * T2.dayGap) day = i; });
  const recording = day >= 0 && t < T2.firstDay + DAYS.length * T2.dayGap + 300;
  const notified = t >= T2.notify;
  const flowStart = L.horizontal ? { x: L.left.x + 70, y: L.left.y } : { x: L.left.x, y: L.left.y + 100 };
  const flowCurve = curve(flowStart, towards(E, flowStart, L.r + 16), L.horizontal);

  return (
    <g>
      {/* MSME */}
      <Shop {...L.left} />
      <Label x={L.left.x} y={L.left.y + 80} title="Mukamana Grocery" sub="Example business · Retail" />

      {/* calendar of daily records */}
      <g>
        <text x={L.calendar.x} y={L.calendar.y - 26} textAnchor="middle" fontSize={11} fontWeight={700} letterSpacing={1.2} fill={C.body}>DAILY RECORDS</text>
        {DAYS.map((_, i) => {
          const cx = L.calendar.x + (i - 3) * 34;
          const filled = i <= day;
          return (
            <g key={i}>
              <rect x={cx - 14} y={L.calendar.y - 14} width={28} height={28} rx={6} fill={filled ? C.brand : C.white} stroke={filled ? C.brand : C.line} strokeWidth={1.5} />
              <text x={cx} y={L.calendar.y + 4.5} textAnchor="middle" fontSize={11} fontWeight={700} fill={filled ? C.white : C.muted}>D{i + 1}</text>
            </g>
          );
        })}
      </g>

      {/* flow path shop -> engine with one data packet per day */}
      <path d={d(flowCurve)} fill="none" stroke={C.line} strokeWidth={2} strokeDasharray="4 6" />
      {DAYS.map((dd, i) => {
        const u = seg(t, T2.firstDay + i * T2.dayGap, T2.flyDur);
        if (u <= 0 || u >= 1) return null;
        const q = at(flowCurve, ease(u));
        return (
          <g key={i} transform={`translate(${q.x} ${q.y})`}>
            <circle r={13} fill={C.success} />
            <text y={4} textAnchor="middle" fontSize={9.5} fontWeight={800} fill={C.white}>RWF</text>
            <rect x={-42} y={-40} width={84} height={20} rx={10} fill={C.white} stroke={C.success} strokeWidth={1.2} />
            <text y={-26} textAnchor="middle" fontSize={11} fontWeight={700} fill={C.success}>+{Math.round(dd.sales / 1000)}k sales</text>
          </g>
        );
      })}

      {/* daily profit bars under the engine (wide layout only: on phones they would sit on the lines) */}
      {L.horizontal && <g>
        {DAYS.map((dd, i) => {
          const grow = ease(seg(t, T2.firstDay + i * T2.dayGap + T2.flyDur, 400));
          const h = (dd.profit / 102000) * 42 * grow;
          const bx = L.spark.x + (i - 3) * 20;
          return <rect key={i} x={bx - 7} y={L.spark.y + 30 - h} width={14} height={h} rx={2} fill={i === day ? C.brand : '#a9d4ee'} />;
        })}
        <text x={L.spark.x} y={L.spark.y + 47} textAnchor="middle" fontSize={11} fill={C.body}>Daily profit</text>
      </g>}

      {/* engine -> opportunities */}
      {OPPS.map((o, i) => {
        const node = L.opps[i];
        const unlockDay = DAYS.findIndex((dd) => dd.score >= o.needs);
        const unlockAt = unlockDay < 0 ? Infinity : T2.firstDay + unlockDay * T2.dayGap + T2.flyDur + 500;
        const p = ease(seg(t, unlockAt, 500));
        const ok = p >= 1;
        const target = L.horizontal ? { x: node.x - 26, y: node.y } : { x: node.x, y: node.y - 26 };
        const from = towards(E, target, L.r + 16);
        const c = curve(from, target, L.horizontal);
        return (
          <g key={o.name}>
            <path d={d(c)} fill="none" stroke={C.line} strokeWidth={1.2} strokeDasharray="2 5" />
            <Draw c={c} p={p} color={C.success} width={2.5} />
            <circle cx={node.x} cy={node.y} r={26} fill={ok ? C.success : C.white} stroke={ok ? C.success : C.line} strokeWidth={2} />
            <Landmark x={node.x - 11} y={node.y - 11} size={22} color={ok ? C.white : C.brandStrong} />
            {L.horizontal ? (
              <g>
                <text x={node.x + 38} y={node.y - 8} fontSize={13.5} fontWeight={700} fill={C.ink}>{o.name}</text>
                <text x={node.x + 38} y={node.y + 9} fontSize={11.5} fill={C.body}>{o.lender}</text>
                <text x={node.x + 38} y={node.y + 26} fontSize={11.5} fontWeight={700} fill={ok ? C.success : C.muted}>{ok ? 'Recommended' : `Needs ${o.needs}% readiness`}</text>
              </g>
            ) : (
              <g>
                <text x={node.x} y={node.y + 44} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={C.ink}>{o.short}</text>
                <text x={node.x} y={node.y + 59} textAnchor="middle" fontSize={10.5} fontWeight={700} fill={ok ? C.success : C.muted}>{ok ? 'Recommended' : `Needs ${o.needs}%`}</text>
              </g>
            )}
          </g>
        );
      })}

      <Engine
        L={L} t={t} working={recording} progress={score / 100} big={`${Math.round(score)}%`}
        status={recording ? `Updating · day ${day + 1}` : 'Loan readiness'}
      />

      {/* notification */}
      {notified && (() => {
        const p = ease(seg(t, T2.notify, 450));
        const w = 270, h = 52;
        return (
          <g opacity={p} transform={`translate(${L.notify.x} ${L.notify.y + (1 - p) * 14})`}>
            <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={12} fill={C.white} stroke={C.brand} strokeWidth={1.5} style={{ filter: 'drop-shadow(0 6px 14px rgba(15,23,42,0.12))' }} />
            <circle cx={-w / 2 + 26} cy={0} r={15} fill={C.brandSoft} />
            <Bell x={-w / 2 + 17} y={-9} size={18} color={C.brand} />
            <text x={-w / 2 + 50} y={-4} fontSize={12.5} fontWeight={700} fill={C.ink}>New for you: Working capital loan</text>
            <text x={-w / 2 + 50} y={13} fontSize={11.5} fill={C.body}>Lakeview Microfinance · ready to apply</text>
          </g>
        );
      })()}
    </g>
  );
}

// ---------------- player ----------------
/*
 * Step title: letters cascade in (3D flip up, blur to sharp, spring) and lift away
 * blurred when the next step arrives. The last word is set in the brand colour.
 */
const LETTER = {
  hidden: { opacity: 0, y: '0.55em', rotateX: -95, filter: 'blur(8px)' },
  show: (i: number) => ({
    opacity: 1, y: '0em', rotateX: 0, filter: 'blur(0px)',
    transition: { delay: 0.05 + i * 0.03, type: 'spring' as const, stiffness: 320, damping: 19 },
  }),
  exit: (i: number) => ({
    opacity: 0, y: '-0.45em', filter: 'blur(6px)',
    transition: { delay: i * 0.012, duration: 0.28, ease: 'easeIn' as const },
  }),
};

function StepTitle({ text, still }: { text: string; still: boolean }) {
  const words = text.split(' ');
  let n = 0;
  return (
    <motion.p
      className="col-start-1 row-start-1 m-0 whitespace-nowrap text-center font-heading text-2xl font-bold tracking-tight sm:text-3xl"
      style={{ perspective: 600 }}
      initial={still ? false : 'hidden'}
      animate="show"
      exit={still ? undefined : 'exit'}
      aria-label={text}
    >
      {words.map((word, wi) => (
        <React.Fragment key={wi}>
          <span className={cn('inline-block', wi === words.length - 1 ? 'text-brand' : 'text-ink')} aria-hidden="true">
            {[...word].map((ch) => {
              const i = n++;
              return (
                <motion.span key={i} custom={i} variants={LETTER} className="inline-block" style={{ transformOrigin: '50% 100%' }}>
                  {ch}
                </motion.span>
              );
            })}
          </span>
          {wi < words.length - 1 && ' '}
        </React.Fragment>
      ))}
    </motion.p>
  );
}

function useWide() {
  const query = '(min-width: 768px)';
  const [wide, setWide] = React.useState(() => typeof window === 'undefined' || window.matchMedia(query).matches);
  React.useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setWide(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return wide;
}

export default function EngineAnimation() {
  const reduceMotion = useReducedMotion();
  const ref = React.useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.25 });
  const wide = useWide();
  const L = wide ? WIDE : TALL;
  const [scenario, setScenario] = React.useState<ScenarioId>('lender');
  const [t, setT] = React.useState(reduceMotion ? TOTAL : 0);
  const [paused, setPaused] = React.useState(!!reduceMotion);
  const playing = inView && !paused;

  // Frame clock: advances only while visible and playing.
  React.useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(100, now - last);
      last = now;
      setT((v) => Math.min(TOTAL, v + dt));
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  // End of a scenario: continue with the other one, like a playlist.
  React.useEffect(() => {
    if (!playing || t < TOTAL) return;
    const id = window.setTimeout(() => {
      setScenario((s) => (s === 'lender' ? 'msme' : 'lender'));
      setT(0);
    }, 600);
    return () => window.clearTimeout(id);
  }, [t, playing]);

  const choose = (id: ScenarioId) => { setScenario(id); setT(0); setPaused(false); };
  const current = SCENARIOS.find((s) => s.id === scenario)!;
  const steps = STEPS[scenario];
  let stepIndex = 0;
  steps.forEach((st, i) => { if (t >= st.start) stepIndex = i; });
  const seconds = (ms: number) => `0:${String(Math.floor(ms / 1000)).padStart(2, '0')}`;

  return (
    <div ref={ref} className="mt-10">
      <div role="tablist" aria-label="Engine scenarios" className="flex flex-wrap justify-center gap-2">
        {SCENARIOS.map((s, i) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={scenario === s.id}
            onClick={() => choose(s.id)}
            className={cn(
              'flex min-h-11 items-center gap-2 border px-4 text-sm font-semibold transition-colors',
              scenario === s.id ? 'border-brand bg-brand text-white' : 'border-line bg-white text-body hover:border-slate-300 hover:text-ink'
            )}
          >
            <span className={cn('flex size-5 items-center justify-center text-xs', scenario === s.id ? 'bg-white/20' : 'bg-surface')}>{i + 1}</span>
            {s.label}
          </button>
        ))}
      </div>
      <p className="mx-auto mt-3 max-w-2xl text-center text-sm text-body">{current.caption}</p>

      <div className="mx-auto mt-6 max-w-4xl border border-line bg-white shadow-card">
        <div className="relative">
          {/* pop-up caption for the current step */}
          <div className="pointer-events-none grid justify-items-center px-3 pt-3 md:absolute md:inset-x-0 md:top-2 md:z-10 md:pt-0" aria-live="polite">
            <AnimatePresence initial={false}>
              <StepTitle key={`${scenario}-${stepIndex}`} text={steps[stepIndex].title} still={!!reduceMotion} />
            </AnimatePresence>
          </div>

        <svg
          viewBox={`0 0 ${L.vw} ${L.vh}`}
          className="block h-auto w-full"
          role="img"
          aria-label={`Animation: ${current.label}. ${current.caption}`}
          fontFamily="Inter, sans-serif"
        >
          <defs>
            <pattern id="engine-dots" width="22" height="22" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1.2" fill={C.line} />
            </pattern>
          </defs>
          <rect width={L.vw} height={L.vh} fill="url(#engine-dots)" />
          {scenario === 'lender' ? <LenderScene L={L} t={t} /> : <MsmeScene L={L} t={t} />}
        </svg>
        </div>

        {/* video-style controls */}
        <div className="flex items-center gap-3 border-t border-line px-3 py-2">
          <button
            type="button"
            onClick={() => { if (t >= TOTAL) setT(0); setPaused((p) => !p); }}
            className="flex size-11 shrink-0 items-center justify-center text-ink transition-colors hover:bg-surface"
            aria-label={paused ? 'Play animation' : 'Pause animation'}
          >
            {paused ? <Play className="size-5" /> : <Pause className="size-5" />}
          </button>
          <button
            type="button"
            onClick={() => { setT(0); setPaused(false); }}
            className="flex size-11 shrink-0 items-center justify-center text-ink transition-colors hover:bg-surface"
            aria-label="Replay from the start"
          >
            <RotateCcw className="size-4" />
          </button>
          <input
            type="range"
            min={0}
            max={TOTAL}
            step={50}
            value={Math.round(t)}
            onChange={(e) => { setT(Number(e.target.value)); setPaused(true); }}
            className="h-11 min-w-0 flex-1 cursor-pointer accent-brand"
            aria-label="Animation position"
          />
          <span className="w-20 shrink-0 text-right font-mono text-xs text-body">{seconds(t)} / {seconds(TOTAL)}</span>
        </div>
      </div>
      <p className="mt-3 text-center text-xs text-muted">Illustration with example names and figures.</p>
    </div>
  );
}
