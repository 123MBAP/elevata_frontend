import * as React from 'react';
import { AnimatePresence, motion, useInView, useReducedMotion } from 'framer-motion';
import {
  BadgeCheck, Bell, Building2, Calculator, Check, Clock, Cpu, Landmark, NotebookPen, Pause, Play, RotateCcw, Send, Store,
  Target, TrendingUp,
} from 'lucide-react';
import { cn } from '../../../lib/utils';

/*
 * A scripted, video-like animation of the matching engine. Everything on screen is
 * derived from one clock (`elapsed`), so pause, replay and scenario switching are exact.
 * All names and figures are illustrative examples.
 */

const TICK = 100;
const TOTAL = 12500;

type ScenarioId = 'lender' | 'msme';

const SCENARIOS: { id: ScenarioId; label: string; caption: string }[] = [
  { id: 'lender', label: 'A lender publishes a loan', caption: 'An institution publishes an opportunity and the engine finds the MSMEs it fits.' },
  { id: 'msme', label: 'An MSME records daily', caption: 'Day by day, records build a profile until the right opportunity is recommended.' },
];

// ---------- Scenario 1: lender publishes ----------
const LOAN_FIELDS = [
  { label: 'Product', value: 'Working capital loan' },
  { label: 'Amount', value: '500,000 – 5,000,000 RWF' },
  { label: 'Term and rate', value: '12 months · 14% a year' },
  { label: 'Sectors', value: 'Retail, services, agri-trade' },
];
const ENGINE_CHECKS = [
  { label: 'Sector fit', value: '7 of 7 checked' },
  { label: 'Revenue trend', value: '90-day average' },
  { label: 'Repayment capacity', value: 'Cash flow minus costs' },
  { label: 'Record consistency', value: 'Days recorded' },
];
const MSMES = [
  { name: 'Mukamana Grocery', sector: 'Retail', score: 88, ok: true },
  { name: 'Kalisa Hardware', sector: 'Retail', score: 81, ok: true },
  { name: 'Uwase Tailoring', sector: 'Services', score: 76, ok: true },
  { name: 'Nshuti Agro Supplies', sector: 'Agri-trade', score: 72, ok: true },
  { name: 'Habimana Transport', sector: 'Transport', score: 44, ok: false, reason: 'Sector not covered' },
  { name: 'Iradukunda Salon', sector: 'Services', score: 69, ok: true },
  { name: 'Gasana Bakery', sector: 'Food', score: 51, ok: false, reason: 'Too few records yet' },
];
const T1 = { publish: 2200, receive: 3000, checks: 3400, checkGap: 650, results: 6400, resultGap: 360, summary: 9300 };

// ---------- Scenario 2: MSME records daily ----------
const DAYS = [
  { sales: 142000, costs: 88000, score: 41 },
  { sales: 158000, costs: 91000, score: 52 },
  { sales: 151000, costs: 84000, score: 60 },
  { sales: 176000, costs: 97000, score: 67 },
  { sales: 169000, costs: 90000, score: 73 },
  { sales: 188000, costs: 99000, score: 79 },
  { sales: 204000, costs: 102000, score: 86 },
];
const OPPORTUNITIES = [
  { name: 'Stock financing', lender: 'Horizon SME Bank', needs: 65 },
  { name: 'Working capital loan', lender: 'Lakeview Microfinance', needs: 80 },
  { name: 'Equipment lease', lender: 'Hillside SACCO', needs: 90 },
];
const T2 = { firstDay: 600, dayGap: 1250, notify: 9600 };

const rwf = (n: number) => n.toLocaleString('en-US');
const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

function Panel({ title, icon: Icon, children, className }: { title: string; icon: React.ComponentType<{ className?: string }>; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('flex min-w-0 flex-col border border-white/10 bg-white/[0.04] p-4', className)}>
      <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
        <Icon className="size-4 text-brand" /> {title}
      </p>
      {children}
    </div>
  );
}

/** Line between panels with a data packet moving along it while `active`. */
function Connector({ active, packetKey }: { active: boolean; packetKey: string }) {
  return (
    <div className="relative mx-auto h-8 w-px lg:h-px lg:w-full lg:self-center" aria-hidden="true">
      <span className={cn('absolute inset-0 transition-colors duration-500', active ? 'bg-brand' : 'bg-white/15')} />
      <AnimatePresence>
        {active && (
          <>
            <motion.span
              key={`${packetKey}-v`}
              className="absolute left-1/2 size-2.5 -translate-x-1/2 rounded-full bg-brand shadow-[0_0_12px_2px_rgba(41,152,214,0.7)] lg:hidden"
              initial={{ top: '0%', opacity: 0 }}
              animate={{ top: '100%', opacity: [0, 1, 1, 0] }}
              transition={{ duration: 0.9, ease: 'easeInOut', repeat: Infinity, repeatDelay: 0.2 }}
            />
            <motion.span
              key={`${packetKey}-h`}
              className="absolute top-1/2 hidden size-2.5 -translate-y-1/2 rounded-full bg-brand shadow-[0_0_12px_2px_rgba(41,152,214,0.7)] lg:block"
              initial={{ left: '0%', opacity: 0 }}
              animate={{ left: '100%', opacity: [0, 1, 1, 0] }}
              transition={{ duration: 0.9, ease: 'easeInOut', repeat: Infinity, repeatDelay: 0.2 }}
            />
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

/** The engine core: spins while working, with a status line. */
function EngineCore({ working, status, children }: { working: boolean; status: string; children?: React.ReactNode }) {
  return (
    <Panel title="Elevata engine" icon={Cpu}>
      <div className="flex items-center gap-3">
        <div className="relative flex size-14 shrink-0 items-center justify-center">
          <span className={cn('absolute inset-0 rounded-full border-2 border-brand/25', working && 'border-t-brand animate-spin')} />
          <span className={cn('absolute inset-2 rounded-full border border-white/10', working && 'animate-pulse bg-brand/15')} />
          <Cpu className={cn('size-6 transition-colors', working ? 'text-brand' : 'text-slate-500')} />
        </div>
        <AnimatePresence mode="wait">
          <motion.p
            key={status}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2 }}
            className="text-sm font-semibold text-white"
            aria-live="polite"
          >
            {status}
          </motion.p>
        </AnimatePresence>
      </div>
      {children}
    </Panel>
  );
}

function LenderScenario({ t }: { t: number }) {
  const published = t >= T1.publish;
  const analysing = t >= T1.checks && t < T1.results;
  const matching = t >= T1.results && t < T1.summary;
  const done = t >= T1.summary;
  const analysed = Math.round(7 * clamp01((t - T1.checks) / (T1.results - T1.checks)));
  const revealed = MSMES.filter((_, i) => t >= T1.results + i * T1.resultGap);
  const matches = revealed.filter((m) => m.ok).length;

  const status = done
    ? 'Recommended to 5 of 7 MSMEs'
    : matching
      ? 'Calculating match scores'
      : analysing
        ? `Analysing MSMEs · ${analysed} of 7`
        : t >= T1.receive
          ? 'Opportunity received'
          : 'Waiting for a new opportunity';

  return (
    <div className="grid gap-2 lg:grid-cols-[minmax(0,1fr)_40px_minmax(0,1fr)_40px_minmax(0,1.15fr)] lg:gap-0">
      {/* Lender */}
      <Panel title="Financial institution" icon={Landmark}>
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center bg-brand-strong"><Building2 className="size-4 text-white" /></span>
          <div>
            <p className="text-sm font-semibold text-white">Horizon SME Bank</p>
            <p className="text-xs text-slate-400">Example lender</p>
          </div>
        </div>
        <dl className="mt-3 space-y-1.5">
          {LOAN_FIELDS.map((f, i) => (
            <AnimatePresence key={f.label}>
              {t >= 300 + i * 400 && (
                <motion.div initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} className="flex justify-between gap-3 border-b border-white/5 pb-1.5 text-xs">
                  <dt className="text-slate-400">{f.label}</dt>
                  <dd className="text-right font-medium text-slate-100">{f.value}</dd>
                </motion.div>
              )}
            </AnimatePresence>
          ))}
        </dl>
        <div
          className={cn(
            'mt-4 flex items-center justify-center gap-2 py-2 text-xs font-semibold transition-colors duration-300',
            published ? 'bg-success/20 text-emerald-300' : 'bg-brand text-white'
          )}
        >
          {published ? <><BadgeCheck className="size-4" /> Published</> : <><Send className="size-4" /> Publish opportunity</>}
        </div>
      </Panel>

      <Connector active={t >= T1.publish && t < T1.checks + 600} packetKey="l1" />

      {/* Engine */}
      <EngineCore working={t >= T1.receive && !done} status={status}>
        <ul className="mt-4 space-y-2">
          {ENGINE_CHECKS.map((c, i) => {
            const start = T1.checks + i * T1.checkGap;
            const finished = t >= start + T1.checkGap;
            if (t < start) return null;
            return (
              <motion.li key={c.label} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-2 text-xs">
                <span className={cn('flex size-5 shrink-0 items-center justify-center', finished ? 'bg-success/25 text-emerald-300' : 'bg-brand/25 text-brand')}>
                  {finished ? <Check className="size-3.5" /> : <Calculator className="size-3 animate-pulse" />}
                </span>
                <span className="flex-1 text-slate-200">{c.label}</span>
                <span className="text-slate-400">{c.value}</span>
              </motion.li>
            );
          })}
        </ul>
        <div className="mt-4 h-1.5 bg-white/10">
          <div className="h-full bg-brand transition-[width] duration-100 ease-linear" style={{ width: `${clamp01((t - T1.receive) / (T1.summary - T1.receive)) * 100}%` }} />
        </div>
      </EngineCore>

      <Connector active={t >= T1.results - 200 && t < T1.summary + 1500} packetKey="l2" />

      {/* MSMEs */}
      <Panel title="MSMEs on Elevata" icon={Store}>
        <ul className="space-y-1.5">
          {MSMES.map((m, i) => {
            const shown = t >= T1.results + i * T1.resultGap;
            return (
              <li key={m.name} className={cn('flex items-center gap-2 border px-2.5 py-1.5 text-xs transition-colors duration-300', shown ? (m.ok ? 'border-success/40 bg-success/10' : 'border-white/10 bg-white/[0.03]') : 'border-white/5')}>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-slate-100">{m.name}</span>
                  <span className="block text-xs text-slate-400">{shown && !m.ok ? m.reason : m.sector}</span>
                </span>
                {shown ? (
                  <motion.span initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} className="flex items-center gap-1.5">
                    <span className="font-mono text-slate-300">{m.score}%</span>
                    {m.ok ? (
                      <span className="flex items-center gap-1 bg-success/25 px-1.5 py-0.5 font-semibold text-emerald-300"><Target className="size-3" /> Match</span>
                    ) : (
                      <span className="bg-white/10 px-1.5 py-0.5 font-semibold text-slate-300">Not yet</span>
                    )}
                  </motion.span>
                ) : (
                  <span className="text-slate-500">{analysing && i < analysed ? 'Analysed' : 'Waiting'}</span>
                )}
              </li>
            );
          })}
        </ul>
        <div className={cn('mt-3 flex items-center gap-2 px-3 py-2 text-xs font-semibold transition-colors duration-300', done ? 'bg-success/20 text-emerald-300' : 'bg-white/5 text-slate-400')}>
          <Target className="size-4" />
          {done ? 'Recommended to 5 of 7 MSMEs' : `${matches} match${matches === 1 ? '' : 'es'} so far`}
        </div>
      </Panel>
    </div>
  );
}

function MsmeScenario({ t }: { t: number }) {
  let dayIndex = -1;
  DAYS.forEach((_, i) => { if (t >= T2.firstDay + i * T2.dayGap) dayIndex = i; });
  const score = dayIndex >= 0 ? DAYS[dayIndex].score : 0;
  const recording = dayIndex >= 0 && t < T2.firstDay + DAYS.length * T2.dayGap;
  const notified = t >= T2.notify;
  const justRecorded = dayIndex >= 0 && t - (T2.firstDay + dayIndex * T2.dayGap) < 700;

  return (
    <div className="grid gap-2 lg:grid-cols-[minmax(0,1fr)_40px_minmax(0,1fr)_40px_minmax(0,1.15fr)] lg:gap-0">
      {/* MSME records */}
      <Panel title="MSME daily records" icon={NotebookPen}>
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center bg-brand"><Store className="size-4 text-white" /></span>
          <div>
            <p className="text-sm font-semibold text-white">Mukamana Grocery</p>
            <p className="text-xs text-slate-400">Example business · Retail</p>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-[auto_1fr_1fr] gap-x-3 border-b border-white/10 pb-1 text-xs uppercase tracking-wider text-slate-500">
          <span>Day</span><span className="text-right">Sales</span><span className="text-right">Costs</span>
        </div>
        <ul className="mt-1 space-y-1">
          {DAYS.map((d, i) =>
            i <= dayIndex ? (
              <motion.li key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} className={cn('grid grid-cols-[auto_1fr_1fr] gap-x-3 px-1 py-0.5 text-xs', i === dayIndex && justRecorded && 'bg-brand/15')}>
                <span className="w-8 text-slate-400">D{i + 1}</span>
                <span className="text-right font-mono text-slate-100">{rwf(d.sales)}</span>
                <span className="text-right font-mono text-slate-400">{rwf(d.costs)}</span>
              </motion.li>
            ) : null
          )}
        </ul>
        {dayIndex < 0 && <p className="mt-2 text-xs text-slate-500">Waiting for the first record…</p>}
      </Panel>

      <Connector active={recording} packetKey="m1" />

      {/* Engine */}
      <EngineCore
        working={recording}
        status={notified ? 'New opportunity recommended' : recording ? `Updating profile · day ${dayIndex + 1}` : dayIndex >= 0 ? 'Profile up to date' : 'Waiting for records'}
      >
        <div className="mt-4">
          <div className="flex items-baseline justify-between text-xs">
            <span className="text-slate-300">Loan readiness</span>
            <span className="font-mono text-lg font-semibold text-white">{score}%</span>
          </div>
          <div className="mt-1.5 h-2 bg-white/10">
            <div className="h-full bg-brand transition-[width] duration-500 ease-out" style={{ width: `${score}%` }} />
          </div>
        </div>
        <ul className="mt-4 space-y-1.5 text-xs">
          {[
            { label: 'Days recorded', value: `${Math.max(0, dayIndex + 1)}` },
            { label: 'Average daily profit', value: dayIndex >= 0 ? `${rwf(Math.round(DAYS.slice(0, dayIndex + 1).reduce((s, d) => s + d.sales - d.costs, 0) / (dayIndex + 1)))} RWF` : '–' },
            { label: 'Sales trend', value: dayIndex >= 1 ? `+${Math.round(((DAYS[dayIndex].sales - DAYS[0].sales) / DAYS[0].sales) * 100)}%` : '–' },
          ].map((r) => (
            <li key={r.label} className="flex justify-between border-b border-white/5 pb-1">
              <span className="text-slate-400">{r.label}</span>
              <span className="font-mono text-slate-100">{r.value}</span>
            </li>
          ))}
        </ul>
      </EngineCore>

      <Connector active={recording || (notified && t < T2.notify + 1500)} packetKey="m2" />

      {/* Opportunities */}
      <Panel title="Opportunities for this MSME" icon={Target}>
        <ul className="space-y-1.5">
          {OPPORTUNITIES.map((o) => {
            const ok = score >= o.needs;
            return (
              <li key={o.name} className={cn('flex items-center gap-2 border px-2.5 py-2 text-xs transition-colors duration-500', ok ? 'border-success/40 bg-success/10' : 'border-white/10 bg-white/[0.03]')}>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-slate-100">{o.name}</span>
                  <span className="block text-xs text-slate-400">{o.lender}</span>
                </span>
                {ok ? (
                  <motion.span key="ok" initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} className="flex items-center gap-1 bg-success/25 px-1.5 py-0.5 font-semibold text-emerald-300">
                    <Check className="size-3" /> Recommended
                  </motion.span>
                ) : (
                  <span className="flex items-center gap-1 text-slate-400"><Clock className="size-3" /> Needs {o.needs}%</span>
                )}
              </li>
            );
          })}
        </ul>
        <AnimatePresence>
          {notified && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-3 flex items-start gap-2.5 bg-white px-3 py-2.5 text-xs text-ink shadow-lg">
              <Bell className="mt-0.5 size-4 shrink-0 text-brand" />
              <span>
                <span className="block font-semibold">New for you: Working capital loan</span>
                <span className="text-body">Lakeview Microfinance · ready to apply</span>
              </span>
            </motion.div>
          )}
        </AnimatePresence>
        {!notified && (
          <p className="mt-3 flex items-center gap-2 text-xs text-slate-400"><TrendingUp className="size-4" /> Keep recording to unlock more</p>
        )}
      </Panel>
    </div>
  );
}

export default function EngineAnimation() {
  const reduceMotion = useReducedMotion();
  const ref = React.useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.3 });
  const [scenario, setScenario] = React.useState<ScenarioId>('lender');
  const [elapsed, setElapsed] = React.useState(reduceMotion ? TOTAL : 0);
  const [paused, setPaused] = React.useState(!!reduceMotion);

  const playing = inView && !paused;

  React.useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setElapsed((e) => Math.min(TOTAL, e + TICK));
    }, TICK);
    return () => window.clearInterval(id);
  }, [playing]);

  // End of a scenario: move on to the other one, like a playlist.
  React.useEffect(() => {
    if (!playing || elapsed < TOTAL) return;
    const id = window.setTimeout(() => {
      setScenario((s) => (s === 'lender' ? 'msme' : 'lender'));
      setElapsed(0);
    }, 0);
    return () => window.clearTimeout(id);
  }, [elapsed, playing]);

  const choose = (id: ScenarioId) => {
    setScenario(id);
    setElapsed(0);
    setPaused(false);
  };
  const current = SCENARIOS.find((s) => s.id === scenario)!;

  return (
    <div ref={ref} className="mt-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Engine scenarios" className="flex flex-wrap gap-2">
          {SCENARIOS.map((s, i) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={scenario === s.id}
              onClick={() => choose(s.id)}
              className={cn(
                'flex min-h-11 items-center gap-2 border px-4 text-sm font-semibold transition-colors',
                scenario === s.id ? 'border-brand bg-brand text-white' : 'border-white/15 text-slate-300 hover:border-white/30 hover:text-white'
              )}
            >
              <span className={cn('flex size-5 items-center justify-center text-xs', scenario === s.id ? 'bg-white/20' : 'bg-white/10')}>{i + 1}</span>
              {s.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="flex size-11 items-center justify-center border border-white/15 text-white transition-colors hover:bg-white/10"
            aria-label={paused ? 'Play animation' : 'Pause animation'}
          >
            {paused ? <Play className="size-4" /> : <Pause className="size-4" />}
          </button>
          <button
            type="button"
            onClick={() => { setElapsed(0); setPaused(false); }}
            className="flex size-11 items-center justify-center border border-white/15 text-white transition-colors hover:bg-white/10"
            aria-label="Replay from the start"
          >
            <RotateCcw className="size-4" />
          </button>
        </div>
      </div>

      <p className="mt-4 text-sm text-slate-300">{current.caption}</p>

      <div className="mt-5" role="tabpanel" aria-label={current.label}>
        {scenario === 'lender' ? <LenderScenario t={elapsed} /> : <MsmeScenario t={elapsed} />}
      </div>

      <div className="mt-4 flex items-center gap-3 text-xs text-slate-400">
        <div className="h-1 flex-1 bg-white/10" aria-hidden="true">
          <div className="h-full bg-white/60 transition-[width] duration-100 ease-linear" style={{ width: `${(elapsed / TOTAL) * 100}%` }} />
        </div>
        <span>Illustration with example names and figures</span>
      </div>
    </div>
  );
}
