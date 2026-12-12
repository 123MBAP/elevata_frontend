import type { ComponentType } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  PackagePlus,
  ShoppingBag,
  Truck,
  ArrowUpRight,
  Briefcase,
  Target,
  LayoutDashboard,
  LayoutGrid,
  Building2,
  GraduationCap,
  Megaphone,
  CalendarPlus,
  User,
  ClipboardCheck,
  Coins,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { useBusinessTemplate, type CategoryTemplate } from '../lib/categoryTemplate';

/** Card backgrounds: a coloured gradient per action, white icon and label on top. */
const tones = {
  brand: 'from-sky-500 to-sky-700 shadow-sky-500/30',
  green: 'from-emerald-500 to-emerald-700 shadow-emerald-500/30',
  amber: 'from-amber-500 to-orange-600 shadow-amber-500/30',
  rose: 'from-rose-500 to-rose-700 shadow-rose-500/30',
  indigo: 'from-indigo-500 to-indigo-700 shadow-indigo-500/30',
  teal: 'from-teal-500 to-teal-700 shadow-teal-500/30',
  slate: 'from-slate-600 to-slate-800 shadow-slate-500/30',
} as const;

type QuickAction = {
  id: string;
  label: string;
  path: string;
  icon: ComponentType<{ className?: string }>;
  tone: keyof typeof tones;
};

type ActionGroup = { title: string; actions: QuickAction[] };

/**
 * SME cards follow the business category, like Business Activities does:
 * journals the category turns off are hidden, and names come from its template
 * (e.g. "Harvest Sales", "Client Invoices", "Add menu items").
 */
const buildSmeGroups = (template: CategoryTemplate): ActionGroup[] => [
  {
    title: 'Record your business activity',
    actions: [
      {
        id: 'add-product',
        label: `Add ${template.terms.products.toLowerCase()}`,
        path: '/activities?tab=sales&action=add-product',
        icon: PackagePlus,
        tone: 'brand',
      },
      ...(
        [
          { key: 'sales', icon: ShoppingBag, tone: 'green' },
          { key: 'purchases', icon: Truck, tone: 'amber' },
          { key: 'cash_out', icon: ArrowUpRight, tone: 'rose' },
        ] as const
      )
        .filter(({ key }) => template.journals[key]?.enabled !== false)
        .map(({ key, icon, tone }) => ({
          id: key,
          label: template.journals[key].label,
          path: `/activities?tab=${key}`,
          icon,
          tone,
        })),
      {
        id: 'projects',
        label: 'Projects & milestones',
        path: '/activities?tab=projects',
        icon: Briefcase,
        tone: 'indigo',
      },
    ],
  },
  {
    title: 'Grow and get financing',
    actions: [
      {
        id: 'opportunities',
        label: 'View opportunities',
        path: '/opportunity-hub',
        icon: Target,
        tone: 'teal',
      },
      {
        id: 'training',
        label: 'Virtual training',
        path: '/trainings',
        icon: GraduationCap,
        tone: 'indigo',
      },
    ],
  },
  {
    title: 'Your business',
    actions: [
      {
        id: 'dashboard',
        label: 'Go to dashboard',
        path: '/',
        icon: LayoutDashboard,
        tone: 'brand',
      },
      {
        id: 'profile',
        label: 'Company profile',
        path: '/profile',
        icon: Building2,
        tone: 'slate',
      },
    ],
  },
];

const institutionGroups: ActionGroup[] = [
  {
    title: 'Manage financing',
    actions: [
      {
        id: 'publish',
        label: 'Publish opportunities',
        path: '/banker/publisher',
        icon: Megaphone,
        tone: 'green',
      },
      {
        id: 'applications',
        label: 'View applications',
        path: '/banker/applications',
        icon: ClipboardCheck,
        tone: 'teal',
      },
      {
        id: 'repayments',
        label: 'Track repayments',
        path: '/banker/repayments',
        icon: Coins,
        tone: 'amber',
      },
    ],
  },
  {
    title: 'Training and your institution',
    actions: [
      {
        id: 'schedule-training',
        label: 'Schedule virtual training',
        path: '/banker/trainings?action=schedule',
        icon: CalendarPlus,
        tone: 'indigo',
      },
      {
        id: 'dashboard',
        label: 'Go to dashboard',
        path: '/banker',
        icon: LayoutDashboard,
        tone: 'brand',
      },
      {
        id: 'profile',
        label: 'Profile',
        path: '/profile',
        icon: User,
        tone: 'slate',
      },
    ],
  },
];

export default function QuickActions() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { activeSme } = useApp();
  const { template } = useBusinessTemplate(activeSme?.businessType, activeSme?.businessSubType);

  const isInstitution = user?.role === 'FINANCIAL_INSTITUTION' || user?.role === 'ADMIN';
  const groups = isInstitution ? institutionGroups : buildSmeGroups(template);

  return (
    <div className="space-y-4 pb-12 sm:space-y-5">
      {/* Title */}
      <div className="flex items-center gap-3 sm:gap-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand sm:size-12">
          <LayoutGrid className="size-5 sm:size-6" />
        </span>
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-ink sm:text-2xl">Quick actions</h1>
          <p className="mt-0.5 font-heading text-base font-semibold tracking-tight text-ink sm:mt-1 sm:text-xl">What would you like to do today?</p>
        </div>
      </div>

      {/* Action cards, grouped */}
      {groups.map((group) => (
        <section key={group.title} className="space-y-2 sm:space-y-3">
          <h2 className="text-sm font-bold text-ink sm:text-lg">{group.title}</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
            {group.actions.map(({ id, label, path, icon: Icon, tone }) => (
              <button
                key={id}
                type="button"
                onClick={() => navigate(path)}
                className={`group relative flex min-h-28 flex-col items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-br p-3 sm:min-h-40 sm:gap-4 sm:rounded-2xl sm:p-5 text-center text-white shadow-lg transition duration-200 hover:-translate-y-1 hover:shadow-xl hover:brightness-110 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/60 ${tones[tone]}`}
              >
                {/* Soft light circles for depth */}
                <span className="pointer-events-none absolute -right-8 -top-8 size-32 rounded-full bg-white/10" />
                <span className="pointer-events-none absolute -bottom-10 -left-6 size-28 rounded-full bg-white/10" />
                <span className="relative flex size-11 items-center justify-center rounded-xl bg-white/20 sm:size-16 sm:rounded-2xl ring-1 ring-white/30 transition duration-200 group-hover:scale-110 group-hover:bg-white/25">
                  <Icon className="size-6 sm:size-8" />
                </span>
                <span className="relative text-[13px] font-semibold leading-tight !text-white sm:text-base">{label}</span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
