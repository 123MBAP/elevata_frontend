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
  ArrowDownLeft,
  NotebookPen,
  BookOpen,
  Warehouse,
  BarChart3,
  Bot,
  MessageSquare,
  Activity,
  Users,
  Layers,
  Landmark,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { useBusinessTemplate, type CategoryTemplate } from '../lib/categoryTemplate';

/** App icon backgrounds: a coloured gradient per action with a white icon. */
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
 * SME icons follow the business category, like Business Activities does:
 * journals the category turns off are hidden, and names come from its template
 * (e.g. "Harvest Sales", "Client Invoices", "Add menu items").
 * Every page of the full sidebar (SideBar.tsx) and every Business Activities tab is listed.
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
          { key: 'cash_in', icon: ArrowDownLeft, tone: 'teal' },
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
      { id: 'projects', label: 'Client projects', path: '/activities?tab=projects', icon: Briefcase, tone: 'indigo' },
      ...(template.journals.other?.enabled !== false
        ? [{ id: 'other', label: 'Internal projects', path: '/activities?tab=other', icon: NotebookPen, tone: 'slate' as const }]
        : []),
      { id: 'activities', label: 'Business activities', path: '/activities', icon: BookOpen, tone: 'brand' },
      { id: 'stock', label: 'Business stock', path: '/stock', icon: Warehouse, tone: 'teal' },
    ],
  },
  {
    title: 'Grow and get financing',
    actions: [
      { id: 'opportunities', label: 'View opportunities', path: '/opportunity-hub', icon: Target, tone: 'teal' },
      { id: 'applications', label: 'My applications', path: '/my-applications', icon: ClipboardCheck, tone: 'green' },
      { id: 'repayments', label: 'Loan repayments', path: '/repayments', icon: Coins, tone: 'amber' },
      { id: 'training', label: 'Virtual training', path: '/trainings', icon: GraduationCap, tone: 'indigo' },
    ],
  },
  {
    title: 'Your business',
    actions: [
      { id: 'dashboard', label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, tone: 'brand' },
      { id: 'reports', label: 'Reports', path: '/reports', icon: BarChart3, tone: 'green' },
      { id: 'copilot', label: 'AI Copilot', path: '/ai-bot', icon: Bot, tone: 'indigo' },
      { id: 'profile', label: 'Company profile', path: '/profile', icon: Building2, tone: 'slate' },
      { id: 'feedback', label: 'Feedback & help', path: '/feedback', icon: MessageSquare, tone: 'amber' },
    ],
  },
];

const institutionGroups: ActionGroup[] = [
  {
    title: 'Manage financing',
    actions: [
      { id: 'publish', label: 'Publish opportunities', path: '/banker/publisher', icon: Megaphone, tone: 'green' },
      { id: 'applications', label: 'View applications', path: '/banker/applications', icon: ClipboardCheck, tone: 'teal' },
      { id: 'repayments', label: 'Track repayments', path: '/banker/repayments', icon: Coins, tone: 'amber' },
      { id: 'monitoring', label: 'SME monitoring', path: '/banker/monitoring', icon: Activity, tone: 'rose' },
    ],
  },
  {
    title: 'Training and your institution',
    actions: [
      { id: 'schedule-training', label: 'Schedule virtual training', path: '/banker/trainings?action=schedule', icon: CalendarPlus, tone: 'indigo' },
      { id: 'trainings', label: 'Training manager', path: '/banker/trainings', icon: GraduationCap, tone: 'teal' },
      { id: 'dashboard', label: 'Dashboard', path: '/banker', icon: LayoutDashboard, tone: 'brand' },
      { id: 'copilot', label: 'AI Copilot', path: '/ai-bot', icon: Bot, tone: 'indigo' },
      { id: 'profile', label: 'Profile', path: '/profile', icon: User, tone: 'slate' },
      { id: 'feedback', label: 'Feedback & help', path: '/banker/feedback', icon: MessageSquare, tone: 'amber' },
    ],
  },
];

const adminGroups: ActionGroup[] = [
  {
    title: 'Manage the platform',
    actions: [
      { id: 'users', label: 'Users & approvals', path: '/admin/users', icon: Users, tone: 'brand' },
      { id: 'analytics', label: 'Usage & rankings', path: '/admin/analytics', icon: BarChart3, tone: 'green' },
      { id: 'categories', label: 'Business sectors', path: '/admin/categories', icon: Layers, tone: 'indigo' },
    ],
  },
  {
    title: 'Financing and training',
    actions: [
      { id: 'institutions', label: 'Credit institutions', path: '/banker', icon: Landmark, tone: 'slate' },
      { id: 'publish', label: 'Publish opportunities', path: '/banker/publisher', icon: Megaphone, tone: 'green' },
      { id: 'applications', label: 'View applications', path: '/banker/applications', icon: ClipboardCheck, tone: 'teal' },
      { id: 'repayments', label: 'Track repayments', path: '/banker/repayments', icon: Coins, tone: 'amber' },
      { id: 'monitoring', label: 'SME monitoring', path: '/banker/monitoring', icon: Activity, tone: 'rose' },
      { id: 'schedule-training', label: 'Schedule virtual training', path: '/banker/trainings?action=schedule', icon: CalendarPlus, tone: 'indigo' },
      { id: 'trainings', label: 'Training manager', path: '/banker/trainings', icon: GraduationCap, tone: 'teal' },
    ],
  },
  {
    title: 'Your account',
    actions: [
      { id: 'copilot', label: 'AI Copilot', path: '/ai-bot', icon: Bot, tone: 'indigo' },
      { id: 'profile', label: 'Profile', path: '/profile', icon: User, tone: 'slate' },
      { id: 'feedback', label: 'Feedback & help', path: '/admin/feedback', icon: MessageSquare, tone: 'amber' },
    ],
  },
];

export default function QuickActions() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { activeSme } = useApp();
  const { template } = useBusinessTemplate(activeSme?.businessType, activeSme?.businessSubType);

  const groups =
    user?.role === 'ADMIN' ? adminGroups : user?.role === 'FINANCIAL_INSTITUTION' ? institutionGroups : buildSmeGroups(template);

  return (
    <div className="space-y-4 pb-12 sm:space-y-5">
      {/* Title */}
      <div className="flex items-center gap-3 sm:gap-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand sm:size-12">
          <LayoutGrid className="size-5 sm:size-6" />
        </span>
        <h1 className="min-w-0 text-xl font-bold text-ink sm:text-2xl">What would you like to do today?</h1>
      </div>

      {/* App icons, grouped */}
      {groups.map((group) => (
        <section key={group.title} className="space-y-2 sm:space-y-3">
          <h2 className="text-sm font-bold text-ink sm:text-lg">{group.title}</h2>
          <div className="grid grid-cols-4 gap-x-2 gap-y-4 sm:grid-cols-5 sm:gap-y-6 lg:grid-cols-8">
            {group.actions.map(({ id, label, path, icon: Icon, tone }) => (
              <button
                key={id}
                type="button"
                onClick={() => navigate(path)}
                className="group flex min-w-0 flex-col items-center gap-1.5 rounded-xl text-center focus:outline-none sm:gap-2"
              >
                <span
                  className={`flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-lg transition duration-200 group-hover:scale-105 group-active:scale-95 group-focus-visible:ring-4 group-focus-visible:ring-brand/40 sm:size-20 ${tones[tone]}`}
                >
                  <Icon className="size-7 sm:size-10" />
                </span>
                <span className="w-full break-words text-xs font-medium leading-tight text-ink sm:text-sm">{label}</span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
