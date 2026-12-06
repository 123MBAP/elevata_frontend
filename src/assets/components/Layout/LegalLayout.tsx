import * as React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, ArrowRight, Landmark, Mail, Phone, Printer } from 'lucide-react';
import logo from '../../images/elevata.png';
import { Button } from '../ui';
import { cn } from '../../../lib/utils';
import { SANDBOX } from '../../../lib/sandbox';

export interface LegalSection {
  id: string;
  title: string;
  content: React.ReactNode;
}

interface LegalLayoutProps {
  badge: { icon: React.ComponentType<{ className?: string }>; label: string };
  title: string;
  description: string;
  meta: { label: string; value: string }[];
  sections: LegalSection[];
  printLabel: string;
  /** Link to the companion document (Terms ↔ Privacy). */
  related: { to: string; label: string };
}

/** Shared shell for the public legal pages: header, sandbox banner, hero, contents rail and sections. */
export function LegalLayout({ badge, title, description, meta, sections, printLabel, related }: LegalLayoutProps) {
  const navigate = useNavigate();
  const BadgeIcon = badge.icon;

  return (
    <div className="flex min-h-dvh flex-col bg-surface font-sans text-body">
      {/* Top bar */}
      <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur print:hidden">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="flex size-9 items-center justify-center rounded-lg text-body transition-colors hover:bg-surface hover:text-ink"
              aria-label="Go back"
            >
              <ArrowLeft className="size-5" />
            </button>
            <Link to="/home" className="flex items-center gap-2.5">
              <img src={logo} alt="" className="size-8 object-contain" />
              <span className="font-heading text-lg font-semibold tracking-tight text-ink">Elevata</span>
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" leftIcon={<Printer />} onClick={() => window.print()} className="hidden sm:inline-flex">
              {printLabel}
            </Button>
            <Button size="sm" onClick={() => navigate('/register')}>
              Create account
            </Button>
          </div>
        </div>
      </header>

      {/* Sandbox banner — shown on every legal page */}
      <div className="border-b border-warning-line bg-warning-soft">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-3 text-sm text-warning-ink sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" />
            <span>
              <strong className="font-semibold">Regulatory sandbox testing:</strong> Elevata is currently being tested in the{' '}
              {SANDBOX.regulator} Regulatory Sandbox under restricted and controlled conditions.
            </span>
          </p>
          <a href="#regulatory-sandbox" className="inline-flex shrink-0 items-center gap-1 pl-6 font-semibold text-warning-ink underline-offset-2 hover:underline sm:pl-0 print:hidden">
            What this means <ArrowRight className="size-3.5" />
          </a>
        </div>
      </div>

      {/* Hero */}
      <section className="border-b border-line bg-white">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-line bg-brand-soft px-3 py-1 text-xs font-medium text-brand-strong">
            <BadgeIcon className="size-3.5" />
            {badge.label}
          </span>
          <h1 className="mt-4 font-heading text-2xl font-semibold tracking-tight text-ink sm:text-4xl">{title}</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-body sm:text-base">{description}</p>
          <dl className="mt-6 grid gap-3 sm:grid-cols-3">
            {meta.map((m) => (
              <div key={m.label} className="rounded-xl border border-line bg-surface px-4 py-3">
                <dt className="text-xs font-medium text-muted">{m.label}</dt>
                <dd className="mt-0.5 text-sm font-semibold text-ink">{m.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Body */}
      <main className="mx-auto grid w-full max-w-6xl flex-1 gap-8 px-4 py-8 sm:px-6 sm:py-10 lg:grid-cols-[220px_minmax(0,1fr)]">
        {/* Contents rail */}
        <nav aria-label="On this page" className="hidden lg:block print:hidden">
          <div className="sticky top-24">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted">On this page</p>
            <ol className="space-y-1 border-l border-line">
              {sections.map((s, i) => (
                <li key={s.id}>
                  <a
                    href={`#${s.id}`}
                    className="-ml-px flex gap-2 border-l-2 border-transparent py-1.5 pl-3 text-sm text-body transition-colors hover:border-brand hover:text-brand"
                  >
                    <span className="font-mono text-xs leading-5 text-muted">{String(i + 1).padStart(2, '0')}</span>
                    {s.title}
                  </a>
                </li>
              ))}
            </ol>
          </div>
        </nav>

        <div className="min-w-0 space-y-6">
          <article className="divide-y divide-line rounded-xl border border-line bg-white shadow-card">
            {sections.map((s, i) => (
              <section key={s.id} id={s.id} className="scroll-mt-24 space-y-3 p-5 text-sm leading-relaxed text-body sm:p-8">
                <h2 className="flex items-center gap-3 text-base font-semibold text-ink sm:text-lg">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-brand-soft font-mono text-xs font-bold text-brand">
                    {i + 1}
                  </span>
                  {s.title}
                </h2>
                <div className="space-y-3">{s.content}</div>
              </section>
            ))}
          </article>

          {/* Footer actions */}
          <div className="flex flex-col items-center justify-between gap-4 rounded-xl border border-line bg-white p-5 shadow-card sm:flex-row print:hidden">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
              <Link to={related.to} className="font-medium text-brand underline-offset-2 hover:underline">
                {related.label}
              </Link>
              <span className="text-muted">·</span>
              <Link to="/login" className="text-body hover:text-ink">
                Back to sign in
              </Link>
            </div>
            <Button onClick={() => navigate('/register')} rightIcon={<ArrowRight />}>
              Accept &amp; continue to register
            </Button>
          </div>

          <p className="text-center text-xs text-muted">© 2026 Voltale Ltd. Elevata is a product of Voltale Ltd, Kigali, Rwanda.</p>
        </div>
      </main>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Building blocks used inside sections                               */
/* ------------------------------------------------------------------ */

type Tone = 'warning' | 'success' | 'info';
const toneClasses: Record<Tone, string> = {
  warning: 'border-warning-line bg-warning-soft text-warning-ink',
  success: 'border-success-line bg-success-soft text-success-ink',
  info: 'border-info-line bg-info-soft text-info-ink',
};

export function Callout({ tone = 'info', children }: { tone?: Tone; children: React.ReactNode }) {
  return <div className={cn('space-y-2 rounded-xl border p-4 text-sm leading-relaxed', toneClasses[tone])}>{children}</div>;
}

export function InfoTile({ icon: Icon, title, children }: { icon: React.ComponentType<{ className?: string }>; title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-line bg-surface p-4">
      <div className="flex items-center gap-2 text-sm font-semibold text-ink">
        <span className="flex size-7 items-center justify-center rounded-lg bg-white text-brand shadow-card">
          <Icon className="size-4" />
        </span>
        {title}
      </div>
      <p className="mt-2 text-sm text-body">{children}</p>
    </div>
  );
}

export function BulletList({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="space-y-2">
      {items.map((item, i) => (
        <li key={i} className="flex gap-2.5">
          <span className="mt-2 size-1.5 shrink-0 rounded-full bg-brand" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export function ContactCard({ heading, lines, emails, phones = [] }: { heading: string; lines: string[]; emails: string[]; phones?: string[] }) {
  return (
    <div className="rounded-xl border border-line bg-surface p-4">
      <p className="font-semibold text-ink">{heading}</p>
      {lines.map((l) => (
        <p key={l} className="text-body">{l}</p>
      ))}
      <div className="mt-2 flex flex-wrap gap-2">
        {phones.map((p) => (
          <a key={p} href={`tel:${p.replace(/\s/g, '')}`} className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-2.5 py-1 text-xs font-medium text-brand hover:border-brand-line">
            <Phone className="size-3.5" />
            {p}
          </a>
        ))}
        {emails.map((e) => (
          <a key={e} href={`mailto:${e}`} className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-2.5 py-1 text-xs font-medium text-brand hover:border-brand-line">
            <Mail className="size-3.5" />
            {e}
          </a>
        ))}
      </div>
    </div>
  );
}

/** Key facts of the BNR sandbox participation, shown at the top of the sandbox section. */
export function SandboxFacts() {
  const rows: [string, string][] = [
    ['Regulator', SANDBOX.regulator],
    ['Framework', SANDBOX.regulation],
    ['Testing category', SANDBOX.category],
  ];
  return (
    <div className="overflow-hidden rounded-xl border border-warning-line">
      <div className="flex items-center gap-2 bg-warning-soft px-4 py-3 text-sm font-semibold text-warning-ink">
        <Landmark className="size-4 text-warning" />
        Tested in the BNR Regulatory Sandbox
      </div>
      <dl className="divide-y divide-line bg-white">
        {rows.map(([k, v]) => (
          <div key={k} className="grid gap-1 px-4 py-2.5 sm:grid-cols-[180px_1fr] sm:gap-4">
            <dt className="text-xs font-medium text-muted sm:text-sm">{k}</dt>
            <dd className="text-sm font-medium text-ink">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
