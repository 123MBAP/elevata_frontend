import * as React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight, BadgeCheck, BarChart3, Bot, Building2, Check, ChevronDown, Clock, FileCheck2, GraduationCap,
  Inbox, Landmark, Mail, Megaphone, Menu, NotebookPen, Phone, ScanSearch, ShieldCheck, Store, Target, TrendingUp, X,
} from 'lucide-react';
import logo from '../assets/images/elevata.png';
import momoLogo from '../assets/images/Mobile_money.png';
import airtelLogo from '../assets/images/airtel_money.png';
import bankLogo from '../assets/images/bank_transfer.png';
import { SANDBOX } from '../lib/sandbox';
import { usePageMeta } from '../lib/seo';

const CONTACT = { phone: '+250 791 689 396', phoneHref: 'tel:+250791689396', email: 'info@voltaleltd.com' };

const NAV = [
  { href: '#how-it-works', label: 'How it works' },
  { href: '#features', label: 'Features' },
  { href: '#regulation', label: 'Regulation' },
  { href: '#faq', label: 'FAQ' },
  { href: '#contact', label: 'Contact' },
];

const SME_STEPS = [
  { icon: Store, title: 'Create your account', text: 'Register your business profile in a few minutes.' },
  { icon: NotebookPen, title: 'Record daily activities', text: 'Log sales, expenses and stock as they happen.' },
  { icon: Target, title: 'Get suggested opportunities', text: 'The engine matches you with loans you are likely to qualify for.' },
  { icon: FileCheck2, title: 'Apply and repay', text: 'Apply online, then report repayments for the lender to confirm.' },
];

const FI_STEPS = [
  { icon: Landmark, title: 'Register your institution', text: 'Banks, microfinance institutions and SACCOs are verified before going live.' },
  { icon: Megaphone, title: 'Publish opportunities', text: 'List your loan products with your own amounts, rates and terms.' },
  { icon: Inbox, title: 'Receive applications', text: 'Each application comes with the business activity behind it.' },
  { icon: BadgeCheck, title: 'Decide and follow up', text: 'Approve, disburse and confirm repayments in one ledger.' },
];

const FEATURES = [
  { icon: NotebookPen, title: 'Simple bookkeeping', text: 'Sales, expenses and stock recorded in one place, built around your sector.' },
  { icon: BarChart3, title: 'Clear reports', text: 'See revenue, costs and performance over time without a spreadsheet.' },
  { icon: Target, title: 'Opportunity matching', text: 'Loan opportunities ranked against your real business activity.' },
  { icon: FileCheck2, title: 'Applications and repayments', text: 'Apply, follow decisions and keep every repayment on record.' },
  { icon: Bot, title: 'AI business advisors', text: 'Ask questions about your business, technology and growth plans.' },
  { icon: GraduationCap, title: 'Training', text: 'Join trainings published by financial institutions and partners.' },
];

const FAQS = [
  {
    q: 'Who can use Elevata?',
    a: 'Small and medium businesses operating in Rwanda, and licensed financial institutions such as banks, microfinance institutions and SACCOs that lend to them.',
  },
  {
    q: 'How does Elevata suggest loans?',
    a: 'You record your daily business activity. The matching engine compares your sector, activity and profile with the opportunities institutions publish, and shows the ones you are most likely to qualify for.',
  },
  {
    q: 'Is Elevata regulated?',
    a: `Elevata, by Voltale Ltd, is being tested under the ${SANDBOX.regulator} Regulatory Sandbox as a ${SANDBOX.category.toLowerCase()}.`,
  },
  {
    q: 'How do repayments work?',
    a: 'You pay the lender by MTN MoMo, Airtel Money or bank, then report the payment on Elevata with its transaction reference. The lender confirms receipt and your balance is updated.',
  },
  {
    q: 'How are financial institutions verified?',
    a: 'Institution accounts are reviewed by the Elevata team before they can publish opportunities or see applications.',
  },
];

const fadeUp = {
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.4, ease: 'easeOut' as const },
};

/** FAQ structured data (organisation and site are in index.html). */
const FAQ_STRUCTURED_DATA = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQS.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
};

function SectionHeading({ eyebrow, title, text, id }: { eyebrow: string; title: string; text?: string; id?: string }) {
  return (
    <motion.div {...fadeUp} className="mx-auto max-w-2xl text-center">
      <p className="text-sm font-semibold uppercase tracking-wider text-brand">{eyebrow}</p>
      <h2 id={id} className="mt-2 font-heading text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{title}</h2>
      {text && <p className="mt-4 text-base leading-relaxed text-body">{text}</p>}
    </motion.div>
  );
}

/** Illustration of the product built from UI, so it stays sharp and on-brand. Figures are examples. */
function ProductPreview() {
  const bars = [38, 52, 45, 64, 58, 72, 80];
  return (
    <div className="relative mx-auto w-full max-w-md" aria-hidden="true">
      <div className="border border-line bg-white p-5 shadow-card">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-muted">Example business</p>
            <p className="font-heading text-base font-semibold text-ink">Umucyo Retail Shop</p>
          </div>
          <span className="inline-flex items-center gap-1 bg-success-soft px-2 py-1 text-xs font-medium text-success-ink">
            <TrendingUp className="size-3.5" /> Growing
          </span>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="bg-surface p-3">
            <p className="text-xs text-body">Sales this month</p>
            <p className="mt-1 font-heading text-lg font-semibold text-ink">2,450,000 RWF</p>
          </div>
          <div className="bg-surface p-3">
            <p className="text-xs text-body">Expenses</p>
            <p className="mt-1 font-heading text-lg font-semibold text-ink">1,310,000 RWF</p>
          </div>
        </div>
        <div className="mt-4 flex h-24 items-end gap-2">
          {bars.map((h, i) => (
            <span key={i} className={i === bars.length - 1 ? 'flex-1 bg-brand' : 'flex-1 bg-brand/25'} style={{ height: `${h}%` }} />
          ))}
        </div>
      </div>

      <div className="relative -mt-6 ml-8 border border-brand-line bg-white p-4 shadow-card sm:ml-16">
        <p className="flex items-center gap-1.5 text-xs font-semibold text-brand">
          <Target className="size-3.5" /> Suggested for you
        </p>
        <p className="mt-1 font-heading text-sm font-semibold text-ink">Working capital loan</p>
        <div className="mt-2 flex items-center justify-between text-xs text-body">
          <span>Up to 5,000,000 RWF · 12 months</span>
          <span className="bg-brand-soft px-2 py-0.5 font-semibold text-brand-strong">Strong match</span>
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  usePageMeta({
    title: 'SME loans and financing opportunities in Rwanda',
    description:
      'Elevata connects Rwandan SMEs with loans that fit them. Record your daily business activity, get matched with financing opportunities, and apply online. For banks, MFIs and SACCOs: publish loan products and receive applications.',
    path: '/',
  });

  const [menuOpen, setMenuOpen] = React.useState(false);
  const [openFaq, setOpenFaq] = React.useState<number | null>(0);

  return (
    <div className="min-h-dvh bg-white font-sans text-ink">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(FAQ_STRUCTURED_DATA) }} />

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5" aria-label="Elevata home">
            <img src={logo} alt="" className="size-8 object-contain" />
            <span className="font-heading text-xl font-semibold tracking-tight text-ink">Elevata</span>
          </Link>
          <nav aria-label="Main" className="hidden items-center gap-7 text-sm font-medium text-body lg:flex">
            {NAV.map((n) => (
              <a key={n.href} href={n.href} className="transition-colors hover:text-ink">{n.label}</a>
            ))}
          </nav>
          <div className="hidden items-center gap-2 sm:flex">
            <Link to="/login" className="px-3 py-2 text-sm font-semibold text-ink transition-colors hover:text-brand">Sign in</Link>
            <Link to="/register" className="bg-brand px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-hover">Get started</Link>
          </div>
          <button
            type="button"
            className="flex size-11 items-center justify-center text-ink sm:hidden lg:hidden"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          >
            {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
        {menuOpen && (
          <nav aria-label="Mobile" className="border-t border-line bg-white px-4 py-3 sm:hidden">
            {NAV.map((n) => (
              <a key={n.href} href={n.href} onClick={() => setMenuOpen(false)} className="block py-2.5 text-sm font-medium text-body">{n.label}</a>
            ))}
            <div className="mt-2 grid grid-cols-2 gap-2">
              <Link to="/login" className="border border-line py-2.5 text-center text-sm font-semibold text-ink">Sign in</Link>
              <Link to="/register" className="bg-brand py-2.5 text-center text-sm font-semibold text-white">Get started</Link>
            </div>
          </nav>
        )}
      </header>

      <main>
        {/* Hero */}
        <section className="overflow-hidden bg-gradient-to-b from-brand-soft/60 to-white">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>
              <span className="inline-flex items-center gap-2 border border-warning-line bg-warning-soft px-3 py-1.5 text-xs font-semibold text-warning-ink">
                <ShieldCheck className="size-4" /> Testing under the BNR Regulatory Sandbox
              </span>
              <h1 className="mt-5 font-heading text-4xl font-bold leading-[1.08] tracking-tight text-ink sm:text-5xl lg:text-6xl">
                Where Rwandan SMEs meet <span className="text-brand">the right loan.</span>
              </h1>
              <p className="mt-5 max-w-xl text-lg leading-relaxed text-body">
                Elevata's intelligent engine connects small businesses with financing opportunities that fit them. Your daily business activity becomes the proof lenders need.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/register" className="inline-flex items-center gap-2 bg-brand px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover">
                  Create your account <ArrowRight className="size-4" />
                </Link>
                <a href="#how-it-works" className="inline-flex items-center gap-2 border border-line bg-white px-6 py-3.5 text-sm font-semibold text-ink transition-colors hover:border-slate-300">
                  See how it works
                </a>
              </div>
              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-body">
                {['For SMEs and lenders', 'Built for Rwanda', 'Pay by MoMo, Airtel Money or bank'].map((t) => (
                  <li key={t} className="flex items-center gap-2"><Check className="size-4 text-success" /> {t}</li>
                ))}
              </ul>
            </motion.div>
            <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, delay: 0.1 }}>
              <ProductPreview />
            </motion.div>
          </div>
        </section>

        {/* Engine */}
        <section aria-labelledby="engine-title" className="bg-ink text-white">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <h2 id="engine-title" className="font-heading text-2xl font-semibold tracking-tight !text-white sm:text-3xl">The Elevata matching engine</h2>
            <p className="mt-3 max-w-2xl text-slate-300">It turns everyday records into financing that fits, and gives lenders applications backed by real data.</p>
            <ol className="mt-10 grid gap-6 md:grid-cols-3">
              {[
                { icon: NotebookPen, title: 'You record', text: 'SMEs log sales, expenses and stock every day.' },
                { icon: ScanSearch, title: 'The engine analyses', text: 'It reads activity, sector and profile against what lenders offer.' },
                { icon: Landmark, title: 'You get matched', text: 'The best-fitting opportunities are suggested, ready to apply.' },
              ].map(({ icon: Icon, title, text }, i) => (
                <motion.li key={title} {...fadeUp} transition={{ ...fadeUp.transition, delay: i * 0.08 }} className="border border-white/10 bg-white/5 p-6">
                  <span className="flex size-11 items-center justify-center bg-brand"><Icon className="size-5" /></span>
                  <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-slate-400">Step {i + 1}</p>
                  <h3 className="mt-1 font-heading text-lg font-semibold !text-white">{title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-300">{text}</p>
                </motion.li>
              ))}
            </ol>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" aria-labelledby="how-title" className="scroll-mt-20 py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <SectionHeading id="how-title" eyebrow="How it works" title="One platform, two sides of SME finance" text="Businesses show what they do every day. Lenders publish what they offer. Elevata connects the two." />
            <div className="mt-12 grid gap-6 lg:grid-cols-2">
              {[
                { id: 'smes', icon: Store, title: 'For SMEs', steps: SME_STEPS, cta: 'Register your business', tone: 'bg-brand' },
                { id: 'institutions', icon: Building2, title: 'For financial institutions', steps: FI_STEPS, cta: 'Register your institution', tone: 'bg-brand-strong' },
              ].map(({ id, icon: Icon, title, steps, cta, tone }) => (
                <motion.div key={id} id={id} {...fadeUp} className="flex flex-col border border-line bg-surface p-6 sm:p-8">
                  <div className="flex items-center gap-3">
                    <span className={`flex size-11 items-center justify-center text-white ${tone}`}><Icon className="size-5" /></span>
                    <h3 className="font-heading text-xl font-semibold text-ink">{title}</h3>
                  </div>
                  <ol className="mt-6 flex-1 space-y-5">
                    {steps.map((s, i) => (
                      <li key={s.title} className="flex gap-4">
                        <span className={`flex size-8 shrink-0 items-center justify-center text-sm font-bold text-white ${tone}`}>{i + 1}</span>
                        <div>
                          <p className="flex items-center gap-2 font-semibold text-ink"><s.icon className="size-4 text-brand" /> {s.title}</p>
                          <p className="mt-0.5 text-sm leading-relaxed text-body">{s.text}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                  <Link to="/register" className="mt-7 inline-flex items-center gap-2 self-start text-sm font-semibold text-brand hover:text-brand-hover">
                    {cta} <ArrowRight className="size-4" />
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" aria-labelledby="features-title" className="scroll-mt-20 border-y border-line bg-surface py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <SectionHeading id="features-title" eyebrow="Features" title="Everything an SME needs to become loan-ready" />
            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(({ icon: Icon, title, text }, i) => (
                <motion.div key={title} {...fadeUp} transition={{ ...fadeUp.transition, delay: (i % 3) * 0.06 }} className="border border-line bg-white p-6">
                  <span className="flex size-10 items-center justify-center bg-brand-soft text-brand"><Icon className="size-5" /></span>
                  <h3 className="mt-4 font-heading text-base font-semibold text-ink">{title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-body">{text}</p>
                </motion.div>
              ))}
            </div>

            <motion.div {...fadeUp} className="mt-12 flex flex-col items-center gap-5 border border-line bg-white p-6 text-center sm:flex-row sm:text-left">
              <div className="flex-1">
                <h3 className="font-heading text-base font-semibold text-ink">Repay the way you already pay</h3>
                <p className="mt-1 text-sm text-body">Send repayments by mobile money or bank, then report them on Elevata. Your lender confirms receipt and your balance updates.</p>
              </div>
              <div className="flex items-center gap-3">
                <img src={momoLogo} alt="MTN MoMo" className="size-14 object-contain" loading="lazy" />
                <img src={airtelLogo} alt="Airtel Money" className="size-14 object-contain" loading="lazy" />
                <img src={bankLogo} alt="Bank transfer" className="size-14 object-contain" loading="lazy" />
              </div>
            </motion.div>
          </div>
        </section>

        {/* Regulation */}
        <section id="regulation" aria-labelledby="regulation-title" className="scroll-mt-20 py-20">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-[1fr_1.2fr]">
            <motion.div {...fadeUp}>
              <p className="text-sm font-semibold uppercase tracking-wider text-brand">Regulation</p>
              <h2 id="regulation-title" className="mt-2 font-heading text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Tested under BNR regulatory supervision</h2>
              <p className="mt-4 leading-relaxed text-body">
                Elevata is being tested in the {SANDBOX.regulator} Regulatory Sandbox. The sandbox lets new financial services operate with real users under the central bank's supervision before a full launch.
              </p>
            </motion.div>
            <motion.dl {...fadeUp} className="grid gap-px border border-line bg-line sm:grid-cols-2">
              {[
                { icon: Landmark, term: 'Regulator', value: SANDBOX.regulator },
                { icon: FileCheck2, term: 'Framework', value: SANDBOX.regulation },
                { icon: BadgeCheck, term: 'Category', value: SANDBOX.category },
                { icon: Clock, term: 'Status', value: 'Sandbox testing in progress' },
              ].map(({ icon: Icon, term, value }) => (
                <div key={term} className="bg-white p-5">
                  <dt className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted"><Icon className="size-4 text-brand" /> {term}</dt>
                  <dd className="mt-1.5 text-sm font-medium text-ink">{value}</dd>
                </div>
              ))}
            </motion.dl>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" aria-labelledby="faq-title" className="scroll-mt-20 border-t border-line bg-surface py-20">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <SectionHeading id="faq-title" eyebrow="FAQ" title="Questions, answered" />
            <div className="mt-10 divide-y divide-line border border-line bg-white">
              {FAQS.map(({ q, a }, i) => {
                const open = openFaq === i;
                return (
                  <div key={q}>
                    <h3>
                      <button
                        type="button"
                        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-semibold text-ink transition-colors hover:bg-surface"
                        aria-expanded={open}
                        aria-controls={`faq-${i}`}
                        onClick={() => setOpenFaq(open ? null : i)}
                      >
                        {q}
                        <ChevronDown className={`size-5 shrink-0 text-muted transition-transform ${open ? 'rotate-180' : ''}`} />
                      </button>
                    </h3>
                    <div id={`faq-${i}`} hidden={!open} className="px-5 pb-5 text-sm leading-relaxed text-body">{a}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Contact */}
        <section id="contact" aria-labelledby="contact-title" className="scroll-mt-20 py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <SectionHeading id="contact-title" eyebrow="Contact" title="Talk to the Elevata team" text="Questions about joining as a business or an institution? We are happy to help." />
            <div className="mx-auto mt-10 grid max-w-3xl gap-5 sm:grid-cols-2">
              <a href={CONTACT.phoneHref} className="group flex items-center gap-4 border border-line p-6 transition-colors hover:border-brand">
                <span className="flex size-12 items-center justify-center bg-brand-soft text-brand"><Phone className="size-5" /></span>
                <span>
                  <span className="block text-xs font-semibold uppercase tracking-wider text-muted">Phone</span>
                  <span className="mt-0.5 block font-heading text-lg font-semibold text-ink group-hover:text-brand">{CONTACT.phone}</span>
                </span>
              </a>
              <a href={`mailto:${CONTACT.email}`} className="group flex items-center gap-4 border border-line p-6 transition-colors hover:border-brand">
                <span className="flex size-12 items-center justify-center bg-brand-soft text-brand"><Mail className="size-5" /></span>
                <span>
                  <span className="block text-xs font-semibold uppercase tracking-wider text-muted">Email</span>
                  <span className="mt-0.5 block font-heading text-lg font-semibold text-ink group-hover:text-brand">{CONTACT.email}</span>
                </span>
              </a>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="bg-brand">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-14 sm:px-6 md:flex-row md:items-center">
            <div>
              <h2 className="font-heading text-2xl font-semibold tracking-tight !text-white sm:text-3xl">Ready to grow with the right financing?</h2>
              <p className="mt-2 text-white/85">Create your account and start recording today.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to="/register" className="inline-flex items-center gap-2 bg-white px-6 py-3.5 text-sm font-semibold text-brand-strong transition-colors hover:bg-brand-soft">
                Get started <ArrowRight className="size-4" />
              </Link>
              <Link to="/login" className="inline-flex items-center border border-white/50 px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-white/10">
                Sign in
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-2.5">
            <img src={logo} alt="" className="size-7 object-contain" />
            <div>
              <p className="font-heading font-semibold text-ink">Elevata</p>
              <p className="text-xs text-body">A product of Voltale Ltd</p>
            </div>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-body">
            <Link to="/terms" className="hover:text-ink">Terms &amp; Conditions</Link>
            <Link to="/privacy" className="hover:text-ink">Privacy Policy</Link>
            <a href={`mailto:${CONTACT.email}`} className="hover:text-ink">{CONTACT.email}</a>
            <a href={CONTACT.phoneHref} className="hover:text-ink">{CONTACT.phone}</a>
          </nav>
          <p className="text-xs text-muted">© {new Date().getFullYear()} Voltale Ltd</p>
        </div>
      </footer>
    </div>
  );
}
