import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import logo from '../images/elevata.png';
import { colors } from '../../lib/tokens';
import {
  ShoppingBag,
  Truck,
  ArrowDownLeft,
  ArrowUpRight,
  NotebookPen,
  LayoutDashboard,
  LayoutGrid,
  BookOpen,
  Package,
  Target,
  BarChart3,
  GraduationCap,
  Bot,
  Landmark,
  ClipboardCheck,
  Megaphone,
  Activity,
  Users,
  Layers,
  User,
  ChevronRight,
  ChevronLeft,
  X,
  LogOut,
  MessageSquare,
  Building2,
  Coins,
  Warehouse
} from 'lucide-react';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  isCollapsed?: boolean;
  onCollapse?: () => void;
  onExpand?: () => void;
  onToggleCollapse?: () => void;
}

export default function Sidebar({
  isOpen,
  onClose,
  isCollapsed = true,
  onCollapse,
  onExpand,
  onToggleCollapse
}: SidebarProps) {
  const location = useLocation();
  const { user, logout } = useAuth();
  const { activeSme } = useApp();

  // Close sidebar on Escape key for mobile
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  const isActivitiesRoute =
    location.pathname === '/activities' ||
    location.pathname === '/business-activities' ||
    location.pathname === '/sales' ||
    location.pathname === '/expenses';

  const getActiveActivitySubtab = () => {
    if (!isActivitiesRoute) return null;
    const searchParams = new URLSearchParams(location.search);
    const tab = searchParams.get('tab');
    if (tab) {
      if (tab === 'expenses') return 'cash_out';
      return tab;
    }
    if (location.pathname === '/sales') return 'sales';
    if (location.pathname === '/expenses') return 'cash_out';
    return 'sales';
  };

  const currentActivitySubtab = getActiveActivitySubtab();

  const activitySubtabs = [
    { id: 'sales', label: 'Sales Book', path: '/activities?tab=sales', icon: <ShoppingBag className="w-3.5 h-3.5" /> },
    { id: 'purchases', label: 'Purchases Book', path: '/activities?tab=purchases', icon: <Truck className="w-3.5 h-3.5" /> },
    { id: 'cash_in', label: 'Cash In Journal', path: '/activities?tab=cash_in', icon: <ArrowDownLeft className="w-3.5 h-3.5" /> },
    { id: 'cash_out', label: 'Cash Out & OPEX', path: '/activities?tab=cash_out', icon: <ArrowUpRight className="w-3.5 h-3.5" /> },
    { id: 'other', label: 'Internal projects', path: '/activities?tab=other', icon: <NotebookPen className="w-3.5 h-3.5" /> }
  ];

  // Navigation Items accurately mapped to page content & purpose
  const smeNavItems = [
    {
      id: 'quick-actions',
      path: '/quick-actions',
      label: 'Quick Actions',
      tooltip: 'Shortcuts to common tasks',
      icon: <LayoutGrid className="w-5 h-5" />
    },
    {
      id: 'dashboard',
      path: '/',
      label: 'SME Analytics Dashboard',
      tooltip: 'Executive Financial Overview',
      icon: <LayoutDashboard className="w-5 h-5" />
    },
    {
      id: 'activities',
      path: '/activities',
      label: 'Business Activities & Ledger',
      tooltip: 'Accounting Books & Audit Ledger',
      icon: <BookOpen className="w-5 h-5" />
    },
    {
      id: 'stock',
      path: '/stock',
      label: 'Business Stock',
      tooltip: 'Products & Quantities in Stock',
      icon: <Warehouse className="w-5 h-5" />
    },
    {
      id: 'opportunities',
      path: '/opportunity-hub',
      label: 'Opportunity Hub',
      tooltip: 'Matched Loans, Grants & Financing',
      icon: <Target className="w-5 h-5" />
    },
    {
      id: 'my-applications',
      path: '/my-applications',
      label: 'My Applications',
      tooltip: 'Applications, Statuses & Requirements',
      icon: <ClipboardCheck className="w-5 h-5" />
    },
    {
      id: 'sme-repayments',
      path: '/repayments',
      label: 'Loan Repayments',
      tooltip: 'Disbursed Loans, Payments & Statements',
      icon: <Coins className="w-5 h-5" />
    },
    {
      id: 'reports',
      path: '/reports',
      label: 'Financial Statements & Reports',
      tooltip: 'P&L, Cashflow & Audit Reports',
      icon: <BarChart3 className="w-5 h-5" />
    },
    {
      id: 'trainings',
      path: '/trainings',
      label: 'Virtual Academy & Readiness',
      tooltip: 'SME Readiness & Training Sessions',
      icon: <GraduationCap className="w-5 h-5" />
    },
    {
      id: 'copilot',
      path: '/ai-bot',
      label: 'Elevata AI Copilot',
      tooltip: 'Intelligent Advisory & AI Assistance',
      icon: <Bot className="w-5 h-5" />
    },
    {
      id: 'profile',
      path: '/profile',
      label: 'Profile',
      tooltip: 'Business Profile & Verification',
      icon: <User className="w-5 h-5" />
    }
  ];

  const bankerNavItems = [
    {
      id: 'banker-quick-actions',
      path: '/quick-actions',
      label: 'Quick Actions',
      tooltip: 'Shortcuts to common tasks',
      icon: <LayoutGrid className="w-5 h-5" />
    },
    {
      id: 'banker-panel',
      path: '/banker',
      label: 'Credit Institution Panel',
      tooltip: 'Banker Portfolio & Pipelines',
      icon: <Landmark className="w-5 h-5" />
    },
    {
      id: 'applications',
      path: '/banker/applications',
      label: 'Credit Applications',
      tooltip: 'Underwriting & Loan Reviews',
      icon: <ClipboardCheck className="w-5 h-5" />
    },
    {
      id: 'repayments',
      path: '/banker/repayments',
      label: 'SME Repayment Ledger',
      tooltip: 'Disbursements & Repayment Tracking',
      icon: <Coins className="w-5 h-5" />
    },
    {
      id: 'publisher',
      path: '/banker/publisher',
      label: 'Publish Credit Opportunities',
      tooltip: 'Publish Loans, Grants & Products',
      icon: <Megaphone className="w-5 h-5" />
    },
    {
      id: 'monitoring',
      path: '/banker/monitoring',
      label: 'SME Monitoring Matrix',
      tooltip: 'Borrower Risk & Health Surveillance',
      icon: <Activity className="w-5 h-5" />
    },
    {
      id: 'banker-training',
      path: '/banker/trainings',
      label: 'Training Manager & Sessions',
      tooltip: 'Banker Training Delivery & Courses',
      icon: <GraduationCap className="w-5 h-5" />
    },
    {
      id: 'banker-copilot',
      path: '/ai-bot',
      label: 'AI Banker Copilot',
      tooltip: 'AI Credit Risk & Underwriting Assistant',
      icon: <Bot className="w-5 h-5" />
    },
    {
      id: 'banker-profile',
      path: '/profile',
      label: 'Profile',
      tooltip: 'Institution Profile & Settings',
      icon: <User className="w-5 h-5" />
    }
  ];

  const adminNavItems = [
    {
      id: 'admin-quick-actions',
      path: '/quick-actions',
      label: 'Quick Actions',
      tooltip: 'Shortcuts to common tasks',
      icon: <LayoutGrid className="w-5 h-5" />
    },
    {
      id: 'admin-users',
      path: '/admin/users',
      label: 'User & KYC Management',
      tooltip: 'Manage Users, SMEs & Institutions',
      icon: <Users className="w-5 h-5" />
    },
    {
      id: 'admin-analytics',
      path: '/admin/analytics',
      label: 'System Usage & Rankings',
      tooltip: 'SME usage, opportunities, loans & institution rankings',
      icon: <Activity className="w-5 h-5" />
    },
    {
      id: 'admin-categories',
      path: '/admin/categories',
      label: 'Business Sectors & Master Data',
      tooltip: 'Business Categories & Sectors',
      icon: <Layers className="w-5 h-5" />
    },
    {
      id: 'admin-banker-panel',
      path: '/banker',
      label: 'Credit Institutions Panel',
      tooltip: 'Institutional Portfolio & Pipelines',
      icon: <Landmark className="w-5 h-5" />
    },
    {
      id: 'admin-applications',
      path: '/banker/applications',
      label: 'Financing Applications',
      tooltip: 'Credit Applications Across Platform',
      icon: <ClipboardCheck className="w-5 h-5" />
    },
    {
      id: 'admin-repayments',
      path: '/banker/repayments',
      label: 'SME Repayment Ledger',
      tooltip: 'Disbursements & Repayment Tracking',
      icon: <Coins className="w-5 h-5" />
    },
    {
      id: 'admin-publisher',
      path: '/banker/publisher',
      label: 'Credit Opportunities',
      tooltip: 'Published Institutional Products',
      icon: <Megaphone className="w-5 h-5" />
    },
    {
      id: 'admin-monitoring',
      path: '/banker/monitoring',
      label: 'SME Monitoring Matrix',
      tooltip: 'Borrower Risk & Health Surveillance',
      icon: <Activity className="w-5 h-5" />
    },
    {
      id: 'admin-trainings',
      path: '/banker/trainings',
      label: 'Training Sessions & Manager',
      tooltip: 'Virtual Training Management',
      icon: <GraduationCap className="w-5 h-5" />
    },
    {
      id: 'admin-copilot',
      path: '/ai-bot',
      label: 'Elevata AI Platform Copilot',
      tooltip: 'AI Platform & Risk Assistant',
      icon: <Bot className="w-5 h-5" />
    },
    {
      id: 'admin-profile',
      path: '/profile',
      label: 'Profile',
      tooltip: 'Admin Profile & Settings',
      icon: <User className="w-5 h-5" />
    }
  ];

  const currentNavItems =
    user?.role === 'ADMIN'
      ? adminNavItems
      : user?.role === 'FINANCIAL_INSTITUTION'
      ? bankerNavItems
      : smeNavItems;

  const isItemActive = (path: string) => {
    if (path === '/my-applications' || path === '/opportunity-hub?tab=applications') {
      const searchParams = new URLSearchParams(location.search);
      return (
        location.pathname === '/my-applications' ||
        location.pathname === '/applications' ||
        (location.pathname === '/opportunity-hub' && searchParams.get('tab') === 'applications')
      );
    }
    if (path === '/repayments') {
      return location.pathname === '/repayments' || location.pathname === '/my-repayments';
    }
    if (path === '/opportunity-hub') {
      const searchParams = new URLSearchParams(location.search);
      return (
        location.pathname === '/opportunity-hub' &&
        searchParams.get('tab') !== 'applications'
      );
    }
    if (path === '/activities') {
      return isActivitiesRoute;
    }
    if (path === '/') {
      return location.pathname === '/';
    }
    if (path === '/banker') {
      return location.pathname === '/banker';
    }
    if (path === '/banker/repayments') {
      return location.pathname === '/banker/repayments' || location.pathname === '/banker/ledger';
    }
    if (path === '/admin/users') {
      return location.pathname === '/admin/users';
    }
    if (path === '/trainings') {
      return location.pathname === '/trainings' || location.pathname === '/training-manager';
    }
    if (path === '/banker/trainings') {
      return location.pathname === '/banker/trainings' || location.pathname === '/banker/training-manager';
    }
    if (path === '/profile') {
      return location.pathname === '/profile';
    }
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  // ---- Identity shown in the sidebar (moved here from the old top header) ----
  const orgName =
    user?.role === 'ADMIN'
      ? 'Elevata Platform Admin'
      : user?.role === 'FINANCIAL_INSTITUTION'
      ? user.financialInstitution?.institutionName || 'Credit Institution'
      : activeSme?.name || user?.business?.businessName || 'Business';

  const personName =
    user?.role === 'ADMIN'
      ? 'Administrator'
      : user?.role === 'FINANCIAL_INSTITUTION'
      ? user?.financialInstitution?.representativeName || 'Banker'
      : user?.business?.ownerName || 'Business owner';

  const roleLabel =
    user?.role === 'ADMIN' ? 'Platform admin' : user?.role === 'FINANCIAL_INSTITUTION' ? 'Credit institution' : 'SME account';

  const initials =
    personName
      .split(' ')
      .filter(Boolean)
      .map((n) => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'EL';

  const homePath = user?.role === 'ADMIN' ? '/admin/users' : user?.role === 'FINANCIAL_INSTITUTION' ? '/banker' : '/';
  const feedbackPath =
    user?.role === 'ADMIN' ? '/admin/feedback' : user?.role === 'FINANCIAL_INSTITUTION' ? '/banker/feedback' : '/feedback';

  // ---- EBM-style layout: icon column | label column, one rectangular row per item ----
  const RAIL = 'w-14'; // icon column width (56px)

  type Row = { key: string; to?: string; icon: React.ReactNode; label: React.ReactNode; active?: boolean; title?: string; onClick?: () => void };

  const renderRow = (row: Row, compact: boolean, onNavigate?: () => void) => {
    const content = (
      <>
        {/* Icon cell */}
        <span
          className={`relative flex ${RAIL} shrink-0 items-center justify-center border-b border-white/10 transition-colors ${
            row.active ? 'bg-brand text-white' : 'text-slate-400 group-hover/row:bg-header-raised group-hover/row:text-white'
          }`}
        >
          {row.active && <span className="absolute inset-y-0 left-0 w-1 bg-white" />}
          <span className="[&_svg]:h-5 [&_svg]:w-5">{row.icon}</span>
        </span>
        {/* Label cell */}
        {!compact && (
          <span
            className={`flex min-w-0 flex-1 items-center border-b px-4 py-2 text-sm leading-snug transition-colors ${
              row.active
                ? 'border-header-line bg-white font-semibold text-brand-strong'
                : 'border-header-line bg-header font-medium text-slate-200 group-hover/row:bg-header-raised group-hover/row:text-white'
            }`}
          >
            {row.label}
          </span>
        )}
      </>
    );

    const cls = 'group/row relative flex min-h-12 w-full items-stretch text-left';
    return (
      <div key={row.key} className="group relative">
        {row.to ? (
          <Link
            to={row.to}
            onClick={() => {
              row.onClick?.();
              onNavigate?.();
            }}
            title={compact ? undefined : row.title}
            className={cls}
          >
            {content}
          </Link>
        ) : (
          <button type="button" onClick={row.onClick} className={cls}>
            {content}
          </button>
        )}
        {compact && (
          <div className="pointer-events-none fixed left-[64px] z-50 hidden -translate-y-10 whitespace-nowrap rounded-md bg-ink px-2.5 py-1.5 text-xs font-semibold text-white shadow-lg group-hover:block">
            {row.title || row.label}
          </div>
        )}
      </div>
    );
  };

  const renderSubtabs = (onNavigate?: () => void) =>
    activitySubtabs.map((sub) => {
      const isSubActive = currentActivitySubtab === sub.id;
      return (
        <Link key={sub.id} to={sub.path} onClick={onNavigate} className="group/sub flex min-h-10 items-stretch">
          <span className={`${RAIL} shrink-0`} />
          <span
            className={`flex flex-1 items-center gap-2 border-b border-white/10 pl-7 pr-3 text-sm transition-colors ${
              isSubActive
                ? 'bg-brand-soft font-semibold text-brand-strong'
                : 'bg-header-raised text-slate-300 group-hover/sub:bg-header-line group-hover/sub:text-white'
            }`}
          >
            <span className={isSubActive ? 'text-brand' : 'text-slate-500'}>{sub.icon}</span>
            {sub.label}
          </span>
        </Link>
      );
    });

  // Title row (like "EBM2.1"): logo in the icon column, app + organisation in the label column
  const renderTitle = (compact: boolean, trailing?: React.ReactNode) => (
    <div className="flex h-16 shrink-0 items-stretch bg-white">
      <Link to={homePath} title="Home" className={`flex ${RAIL} shrink-0 items-center justify-center border-b border-slate-300 bg-white`}>
        <span className="flex size-10 items-center justify-center p-0.5">
          <img src={logo} alt="Elevata" className="h-full w-full object-contain" />
        </span>
      </Link>
      {!compact && (
        <div className="flex min-w-0 flex-1 items-center justify-between gap-2 border-b border-slate-300 bg-white pl-3 pr-2">
          <Link to={homePath} className="min-w-0">
            <span className="block font-heading text-base font-bold tracking-wide text-brand-strong">ELEVATA</span>
            <span className="block truncate text-xs font-medium text-slate-500" title={orgName}>
              {orgName}
            </span>
          </Link>
          {trailing}
        </div>
      )}
    </div>
  );

  const renderNavRows = (compact: boolean, onNavigate?: () => void) =>
    currentNavItems.map((item) => (
      <div key={item.id}>
        {renderRow(
          { key: item.id, to: item.path, icon: item.icon, label: item.label, title: item.tooltip, active: isItemActive(item.path) },
          compact,
          onNavigate
        )}
        {!compact && item.id === 'activities' && isActivitiesRoute && renderSubtabs(onNavigate)}
      </div>
    ));

  // Bottom: feedback row + account row (icon column holds the avatar)
  const renderFooter = (compact: boolean, onNavigate?: () => void) => (
    <div className="shrink-0 border-t border-white/15">
      {renderRow(
        {
          key: 'feedback',
          to: feedbackPath,
          title: 'Feedback & help',
          icon: (
            <span className="relative">
              <MessageSquare />
              <span className="absolute -right-0.5 -top-0.5 size-2 rounded-full bg-warning ring-2 ring-header-deep" />
            </span>
          ),
          label: 'Feedback & help',
        },
        compact,
        onNavigate
      )}
      <div className="flex min-h-14 items-stretch">
        <Link
          to="/profile"
          onClick={onNavigate}
          title={`${personName} · Profile`}
          className={`flex ${RAIL} shrink-0 items-center justify-center`}
        >
          <span className="flex size-9 items-center justify-center rounded-full bg-white text-xs font-bold text-brand-strong ring-2 ring-white/40">
            {initials}
          </span>
        </Link>
        {!compact && (
          <div className="flex min-w-0 flex-1 items-center gap-2 bg-header-deep pl-4 pr-2">
            <Link to="/profile" onClick={onNavigate} className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-white">{personName}</span>
              <span className="block truncate text-xs text-white/70">{roleLabel}</span>
            </Link>
            <button
              type="button"
              onClick={async () => {
                await logout();
              }}
              title="Sign out"
              aria-label="Sign out"
              className="flex size-9 shrink-0 items-center justify-center rounded-md text-white/75 transition hover:bg-white hover:text-danger"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
      {compact && (
        <button
          type="button"
          onClick={async () => {
            await logout();
          }}
          title="Sign out"
          aria-label="Sign out"
          className={`flex h-10 ${RAIL} items-center justify-center text-white/75 transition hover:bg-white/10 hover:text-white`}
        >
          <LogOut className="h-4 w-4" />
        </button>
      )}
    </div>
  );

  // Column backgrounds: dark icon column on the left, label column (light below the items)
  const columnsBg = {
    background: `linear-gradient(to right, ${colors.headerDeep} 56px, ${colors.header} 56px)`,
  };

  return (
    <>
      {/* DESKTOP SIDEBAR — EBM layout */}
      <aside
        onMouseEnter={() => {
          if (isCollapsed) onExpand?.();
        }}
        style={isCollapsed ? { background: colors.headerDeep } : columnsBg}
        className={`fixed inset-y-0 left-0 z-[35] hidden select-none flex-col overflow-hidden text-white shadow-lg transition-all duration-200 md:flex ${
          isCollapsed ? 'w-14' : 'w-64'
        }`}
      >
        {renderTitle(
          isCollapsed,
          onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              title="Collapse menu"
              aria-label="Collapse menu"
              className="rounded-md p-1.5 text-slate-500 transition hover:bg-brand-soft hover:text-brand-strong"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
          )
        )}

        <nav className="no-scrollbar flex-1 overflow-y-auto overflow-x-hidden">
          {renderNavRows(isCollapsed, onCollapse)}
        </nav>

        {isCollapsed && onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            title="Expand menu"
            aria-label="Expand menu"
            className={`flex h-10 ${RAIL} shrink-0 items-center justify-center border-t border-white/10 text-white/75 transition hover:bg-white/10 hover:text-white`}
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        )}
        {renderFooter(isCollapsed)}
      </aside>

      {/* MOBILE DRAWER — same layout */}
      <div
        className={`fixed inset-0 z-[60] transition-opacity duration-200 md:hidden ${
          isOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={onClose} />
        <aside
          style={columnsBg}
          className={`fixed inset-y-0 left-0 flex w-72 flex-col text-white shadow-modal transition-transform duration-200 ease-in-out ${
            isOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          {renderTitle(
            false,
            <button
              onClick={onClose}
              className="rounded-md p-1.5 text-slate-500 transition hover:bg-brand-soft hover:text-brand-strong"
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>
          )}
          <nav className="no-scrollbar flex-1 overflow-y-auto">{renderNavRows(false, onClose)}</nav>
          {renderFooter(false, onClose)}
        </aside>
      </div>
    </>
  );
}
