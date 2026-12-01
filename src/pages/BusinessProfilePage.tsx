import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Building2,
  Cpu,
  Coins,
  Users,
  Target,
  Save,
  CheckCircle,
  AlertCircle,
  Plus,
  Trash2,
  Wrench,
  ShieldCheck,
  TrendingUp,
  Edit3,
  X,
  Layers,
  PieChart,
  MessageSquare,
  Search,
  FileText,
  Activity,
  Check,
  Bell,
  Briefcase,
  MapPin,
  DollarSign,
  HelpCircle,
  Sparkles,
  ExternalLink,
  Phone,
  Mail,
  Compass
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import { formatRWF } from '../lib/mockData';
import { invalidateCategoryCache, useBusinessTemplate } from '../lib/categoryTemplate';
import { Card } from '../assets/components/ui/card';
import { Input } from '../assets/components/ui/input';
import { buildBalanceSheet, suggestedLife, valueEquipment } from '../lib/balanceSheet';
import { toLocalInputDate } from '../lib/ledgerClassification';
import { maintenanceByEquipment, nextServiceDue } from '../lib/maintenance';

export interface EquipmentItem {
  id: string;
  name: string;
  category: string;
  description?: string;
  utilisation?: string;
  /** Purchase cost (FRW). */
  value: number;
  condition: string;
  /** YYYY-MM-DD bought / put into use. */
  acquiredOn?: string;
  /** Expected service life in years (drives depreciation on the balance sheet). */
  usefulLifeYears?: number;
}

export type ProfileTab = 'general' | 'equipment' | 'balance' | 'workforce' | 'strategy';

export const EQUIPMENT_CATEGORIES = [
  'Technology & Computers',
  'Storage & Refrigeration',
  'Logistics & Transport',
  'Power & Backup Energy',
  'Manufacturing & Tools',
  'Office Furniture & Fixtures',
  'Agriculture & Processing',
  'Other Assets'
];

export const EQUIPMENT_CONDITIONS = [
  'Operational (Excellent)',
  'Operational (Good)',
  'Needs Maintenance',
  'Standby / Backup',
  'Decommissioned'
];

export default function BusinessProfilePage() {
  const { user } = useAuth();
  const { refreshBusinessData, activeSme, products, applications } = useApp();
  const isAdmin = user?.role === 'ADMIN';
  const isFI = user?.role === 'FINANCIAL_INSTITUTION';

  const [activeTab, setActiveTab] = useState<ProfileTab>('general');
  const [isEditing, setIsEditing] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showAttentionBanner, setShowAttentionBanner] = useState(true);
  const [showLedgerView, setShowLedgerView] = useState(true);

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 3800);
  };

  // SME Profile State with smart defaults
  const [smeForm, setSmeForm] = useState({
    businessName: '',
    ownerName: '',
    email: '',
    phone: '',
    businessType: '',
    businessSubType: '',
    province: '',
    district: '',
    sector: '',
    cell: '',
    village: '',
    knownPlace: '',
    latitude: '',
    longitude: '',
    equipments: [] as EquipmentItem[],
    currentAssets: 0,
    fixedAssets: 0,
    shortTermLiabilities: 0,
    longTermLiabilities: 0,
    openingBalance: 0,
    monthlyTurnover: 0,
    grossMarginPercentage: 0,
    fullTimeEmployees: 0,
    partTimeEmployees: 0,
    monthlyPayroll: 0,
    keyRoles: '',
    businessStage: 'Growth / Scaling (3+ yrs)',
    targetMarket: '',
    primaryProducts: '',
    operationalChallenges: '',
    strategicGoals: '',
    digitizationLevel: 'Medium (POS & Mobile Money enabled)',
    sectorDetails: {} as Record<string, string>
  });

  // Financial Institution Form State
  const [fiForm, setFiForm] = useState({
    institutionName: '',
    representativeName: '',
    email: '',
    phone: '',
    category: 'Commercial Bank',
    operatingScope: 'National (Rwanda)',
    licenseNumber: '',
    website: ''
  });

  // Backup state for cancellation
  const [initialSmeData, setInitialSmeData] = useState<typeof smeForm | null>(null);
  const [initialFiData, setInitialFiData] = useState<typeof fiForm | null>(null);

  // Dynamic business categories from DB
  const [availableCategories, setAvailableCategories] = useState<string[]>([]);

  // Fetch registered user, business details, and categories
  useEffect(() => {
    const loadCategories = async () => {
      try {
        const res = await apiRequest('/categories');
        if (res?.success && Array.isArray(res.data?.categories)) {
          const names = res.data.categories
            .map((category: { businessType?: string; cat_name?: string }) => category.businessType || category.cat_name)
            .filter(Boolean) as string[];
          setAvailableCategories(Array.from(new Set(names)));
        }
      } catch (error) {
        console.warn('Unable to load business categories:', error);
      }
    };
    loadCategories();

    const loadProfileData = async () => {
      try {
        if (isFI) {
          const res = await apiRequest('/users/profile');
          if (res.success && res.data && res.data.user) {
            const u = res.data.user;
            const fi = u.financialInstitution || {};
            const loadedFi = {
              institutionName: fi.institutionName || '',
              representativeName: fi.representativeName || '',
              email: u.email || '',
              phone: u.phone || '',
              category: fi.category || 'Commercial Bank',
              operatingScope: fi.operatingScope || 'National (Rwanda)',
              licenseNumber: fi.licenseNumber || '',
              website: fi.website || ''
            };
            setFiForm(loadedFi);
            setInitialFiData(loadedFi);
          }
        } else if (!isAdmin) {
          // SME user
          const res = await apiRequest('/business/me');
          if (res.success && res.data && res.data.business) {
            const b = res.data.business;
            const op = b.operational || {};

            const loadedSme = {
              businessName: b.businessName || '',
              ownerName: b.ownerName || '',
              email: user?.email || '',
              phone: user?.phone || '',
              businessType: b.businessType || '',
              businessSubType: b.businessSubType || '',
              province: b.province || '',
              district: b.district || '',
              sector: b.sector || '',
              cell: b.cell || '',
              village: b.village || '',
              knownPlace: b.knownPlace || '',
              latitude: b.latitude ? String(b.latitude) : '',
              longitude: b.longitude ? String(b.longitude) : '',
              equipments: Array.isArray(op.equipments) ? op.equipments : [],
              currentAssets: op.currentAssets ?? 0,
              fixedAssets: op.fixedAssets ?? 0,
              shortTermLiabilities: op.shortTermLiabilities ?? 0,
              longTermLiabilities: op.longTermLiabilities ?? 0,
              openingBalance: Number(op.openingBalance ?? 0),
              monthlyTurnover: op.monthlyTurnover ?? 0,
              grossMarginPercentage: op.grossMarginPercentage ?? 0,
              fullTimeEmployees: op.fullTimeEmployees ?? 0,
              partTimeEmployees: op.partTimeEmployees ?? 0,
              monthlyPayroll: op.monthlyPayroll ?? 0,
              keyRoles: op.roles ? (Array.isArray(op.roles) ? op.roles.join(', ') : op.roles) : '',
              businessStage: op.businessStage || 'Growth / Scaling (3+ yrs)',
              targetMarket: op.targetMarket || '',
              primaryProducts: op.primaryProducts || '',
              operationalChallenges: op.operationalChallenges || '',
              strategicGoals: op.strategicGoals || '',
              digitizationLevel: op.digitizationLevel || 'Medium (POS & Mobile Money enabled)',
              sectorDetails: op.sectorDetails && typeof op.sectorDetails === 'object' ? op.sectorDetails : {}
            };

            setSmeForm(loadedSme);
            setInitialSmeData(loadedSme);
          }
        }
      } catch (error: unknown) {
        console.error('Failed to load profile details:', error);
      }
    };

    if (user) {
      loadProfileData();
    }
  }, [user, isFI, isAdmin]);

  // Category template for the selected business type (updates as soon as the category changes).
  const { template } = useBusinessTemplate(
    isAdmin || isFI ? null : smeForm.businessType || null,
    isAdmin || isFI ? null : smeForm.businessSubType || null
  );
  const equipmentCategories = template.equipmentCategories.length ? template.equipmentCategories : EQUIPMENT_CATEGORIES;
  const setSectorDetail = (key: string, value: string) =>
    setSmeForm((prev) => ({ ...prev, sectorDetails: { ...prev.sectorDetails, [key]: value } }));

  // Derived financial calculations for SME
  const totalEquipmentsValue = smeForm.equipments.reduce((sum, item) => sum + (Number(item.value) || 0), 0);

  // Balance sheet generated from activities, stock, equipment and Elevata loans (no manual entry).
  const balanceSheet = React.useMemo(
    () =>
      buildBalanceSheet({
        sme: activeSme,
        products,
        applications,
        equipment: smeForm.equipments,
        openingCash: Number(smeForm.openingBalance || 0),
        tracksStock: template.tracksStock
      }),
    [activeSme, products, applications, smeForm.equipments, smeForm.openingBalance, template.tracksStock]
  );
  const totalAssets = balanceSheet.summary.totalAssets;
  const totalLiabilities = balanceSheet.summary.totalLiabilities;
  const ownerCapital = balanceSheet.summary.ownerCapital;
  const equipmentBookValue = balanceSheet.equipment.reduce((sum, v) => sum + v.bookValue, 0);

  // Maintenance payments (Business Activities → Cash Out) linked to each machine.
  const maintenance = React.useMemo(() => maintenanceByEquipment(activeSme), [activeSme]);
  const [openHistoryId, setOpenHistoryId] = useState<string | null>(null);
  const totalEmployees = Number(smeForm.fullTimeEmployees || 0) + Number(smeForm.partTimeEmployees || 0);

  // Equipment handlers
  const handleAddEquipment = () => {
    const newItem: EquipmentItem = {
      id: `eq_${Date.now()}`,
      name: '',
      category: equipmentCategories[0] || 'Other Assets',
      description: '',
      utilisation: '80%',
      value: 0,
      condition: 'Operational (Good)',
      acquiredOn: toLocalInputDate(),
      usefulLifeYears: suggestedLife(equipmentCategories[0])
    };
    setSmeForm((prev) => ({
      ...prev,
      equipments: [...prev.equipments, newItem]
    }));
  };

  const handleRemoveEquipment = (id: string) => {
    setSmeForm((prev) => ({
      ...prev,
      equipments: prev.equipments.filter((item) => item.id !== id)
    }));
  };

  const handleEquipmentChange = (id: string, field: keyof EquipmentItem, value: any) => {
    setSmeForm((prev) => ({
      ...prev,
      equipments: prev.equipments.map((item) =>
        item.id !== id
          ? item
          : field === 'category' && (!item.usefulLifeYears || item.usefulLifeYears === suggestedLife(item.category))
          ? { ...item, category: value, usefulLifeYears: suggestedLife(value) }
          : { ...item, [field]: value }
      )
    }));
  };

  const handleCancelEdit = () => {
    if (isFI && initialFiData) {
      setFiForm(initialFiData);
    } else if (initialSmeData) {
      setSmeForm(initialSmeData);
    }
    showToast('Changes discarded.');
  };

  // Submit profile updates
  const handleSaveProfile = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaving(true);

    try {
      if (isFI) {
        await apiRequest('/financial-institution/profile', {
          method: 'PUT',
          body: JSON.stringify(fiForm)
        });
        setInitialFiData({ ...fiForm });
        showToast('Financial Institution profile updated successfully!');
      } else {
        await apiRequest('/business/profile', {
          method: 'PUT',
          body: JSON.stringify({
            businessName: smeForm.businessName,
            ownerName: smeForm.ownerName,
            businessType: smeForm.businessType,
            businessSubType: smeForm.businessSubType || null,
            phone: smeForm.phone,
            province: smeForm.province,
            district: smeForm.district,
            sector: smeForm.sector,
            cell: smeForm.cell,
            village: smeForm.village,
            knownPlace: smeForm.knownPlace,
            latitude: Number(smeForm.latitude) || 0,
            longitude: Number(smeForm.longitude) || 0,
            operational: {
              equipments: smeForm.equipments,
              totalEquipmentValue: totalEquipmentsValue,
              // Generated balance sheet figures (read by lenders, scoring and the AI copilot).
              openingBalance: Number(smeForm.openingBalance || 0),
              currentAssets: balanceSheet.summary.currentAssets,
              fixedAssets: balanceSheet.summary.fixedAssets,
              totalAssets,
              shortTermLiabilities: balanceSheet.summary.shortTermLiabilities,
              longTermLiabilities: balanceSheet.summary.longTermLiabilities,
              totalLiabilities,
              ownerCapital,
              balanceSheetGeneratedAt: new Date().toISOString(),
              monthlyTurnover: smeForm.monthlyTurnover,
              annualRevenue: Number(smeForm.monthlyTurnover) * 12,
              grossMarginPercentage: smeForm.grossMarginPercentage,
              fullTimeEmployees: smeForm.fullTimeEmployees,
              partTimeEmployees: smeForm.partTimeEmployees,
              totalEmployees,
              monthlyPayroll: smeForm.monthlyPayroll,
              roles: smeForm.keyRoles,
              businessStage: smeForm.businessStage,
              targetMarket: smeForm.targetMarket,
              primaryProducts: smeForm.primaryProducts,
              operationalChallenges: smeForm.operationalChallenges,
              strategicGoals: smeForm.strategicGoals,
              digitizationLevel: smeForm.digitizationLevel,
              sectorDetails: smeForm.sectorDetails
            }
          })
        });
        if (
          initialSmeData &&
          (initialSmeData.businessType !== smeForm.businessType || initialSmeData.businessSubType !== smeForm.businessSubType)
        ) {
          invalidateCategoryCache();
          // Other pages read the category from the dashboard data; refresh it so they adapt right away.
          refreshBusinessData().catch(() => undefined);
        }
        setInitialSmeData({ ...smeForm });
        showToast('Business Profile & Financial Ledger saved successfully!');
      }
    } catch (error: unknown) {
      const errMsg = error instanceof Error ? error.message : 'Failed to save profile. Please check the fields and try again.';
      showToast(errMsg, 'error');
    } finally {
      setSaving(false);
    }
  };

  // Tabs Configuration for Folder Bar
  const tabsConfig = [
    {
      id: 'general' as ProfileTab,
      label: 'General & Registry',
      icon: <Building2 className="w-4 h-4" />,
      count: smeForm.businessName ? 1 : 0,
      color: 'text-emerald-600'
    },
    {
      id: 'equipment' as ProfileTab,
      label: 'Machinery & Equipment',
      icon: <Cpu className="w-4 h-4" />,
      count: smeForm.equipments.length,
      color: 'text-brand'
    },
    {
      id: 'balance' as ProfileTab,
      label: 'Balance Sheet & Capital',
      icon: <Coins className="w-4 h-4" />,
      count: balanceSheet.equipment.length + balanceSheet.loans.length,
      color: 'text-brand'
    },
    {
      id: 'workforce' as ProfileTab,
      label: 'Workforce & Payroll',
      icon: <Users className="w-4 h-4" />,
      count: totalEmployees,
      color: 'text-amber-600'
    },
    {
      id: 'strategy' as ProfileTab,
      label: 'Strategy & Intelligence',
      icon: <Target className="w-4 h-4" />,
      count: [smeForm.businessStage, smeForm.digitizationLevel, smeForm.targetMarket, smeForm.operationalChallenges, smeForm.strategicGoals].filter((v) => String(v || '').trim()).length,
      color: 'text-brand'
    }
  ];

  // Ledger Search & Filter
  const [ledgerFilter, setLedgerFilter] = useState<'all' | 'assets' | 'liabilities' | 'equipments' | 'workforce'>('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Structured Audit Ledger Items
  const auditLedgerItems = [
    {
      id: 'prof-name',
      section: 'General Registry',
      category: 'Identity',
      type: 'assets',
      item: 'Enterprise Legal Name',
      value: smeForm.businessName || '—',
      amount: 0,
      status: smeForm.businessName ? 'Provided' : 'Missing',
      notes: `${smeForm.businessType || 'General Enterprise'} | Registered under ${smeForm.ownerName || 'Managing Director'}`
    },
    {
      id: 'prof-loc',
      section: 'General Registry',
      category: 'Location',
      type: 'assets',
      item: 'Operating Address',
      value: `${smeForm.district || 'Kigali'}, ${smeForm.province || 'Rwanda'}`,
      amount: 0,
      status: smeForm.district ? 'Provided' : 'Missing',
      notes: `${smeForm.sector} / ${smeForm.cell} / ${smeForm.village} | Landmark: ${smeForm.knownPlace || 'None'}`
    },
    {
      id: 'prof-ca',
      section: 'Balance Sheet',
      category: 'Current Assets',
      type: 'assets',
      item: 'Current Assets (Cash, Stock, Receivables)',
      value: 'Short-term Liquidity',
      amount: balanceSheet.summary.currentAssets,
      status: 'Generated',
      notes: 'Available cash balance, current inventory, and active customer receivables'
    },
    {
      id: 'prof-fa',
      section: 'Balance Sheet',
      category: 'Fixed Assets',
      type: 'assets',
      item: 'Fixed Assets & Premises',
      value: 'Long-term Capital',
      amount: balanceSheet.summary.fixedAssets,
      status: 'Generated',
      notes: 'Industrial equipment, machinery, motor vehicles, and physical infrastructure'
    },
    {
      id: 'prof-stl',
      section: 'Balance Sheet',
      category: 'Short-term Liabilities',
      type: 'liabilities',
      item: 'Short-term Liabilities (Trade Payables)',
      value: 'Short-term Obligations',
      amount: balanceSheet.summary.shortTermLiabilities,
      status: 'Generated',
      notes: 'Supplier invoices due within 90 days, vendor credit lines, and unpaid utilities'
    },
    {
      id: 'prof-ltl',
      section: 'Balance Sheet',
      category: 'Long-term Liabilities',
      type: 'liabilities',
      item: 'Long-term Liabilities (Term Loans)',
      value: 'Debt Facilities',
      amount: balanceSheet.summary.longTermLiabilities,
      status: 'Generated',
      notes: 'Commercial bank debt, equipment financing mortgages, and long-term credit lines'
    },
    {
      id: 'prof-turnover',
      section: 'Operating Performance',
      category: 'Revenue',
      type: 'assets',
      item: 'Monthly Operating Turnover',
      value: 'Gross Sales Velocity',
      amount: Number(smeForm.monthlyTurnover || 0),
      status: Number(smeForm.monthlyTurnover || 0) > 0 ? 'Self-declared' : 'Not provided',
      notes: `Annualized Projected Revenue: ${formatRWF(Number(smeForm.monthlyTurnover || 0) * 12)} (${smeForm.grossMarginPercentage}% Gross Margin)`
    },
    {
      id: 'prof-payroll',
      section: 'Workforce & Payroll',
      category: 'Operational Cost',
      type: 'workforce',
      item: 'Monthly Staff Payroll',
      value: `${totalEmployees} Personnel (${smeForm.fullTimeEmployees} Full-time, ${smeForm.partTimeEmployees} Casual)`,
      amount: Number(smeForm.monthlyPayroll || 0),
      status: Number(smeForm.monthlyPayroll || 0) > 0 ? 'Self-declared' : 'Not provided',
      notes: `Key Roles: ${smeForm.keyRoles || 'Operational Staff'}`
    },
    ...smeForm.equipments.map((eq, idx) => ({
      id: `eq-item-${eq.id || idx}`,
      section: 'Machinery & Equipment',
      category: eq.category || 'Machinery',
      type: 'equipments',
      item: eq.name || `Equipment #${idx + 1}`,
      value: eq.condition || 'Operational',
      amount: Number(eq.value || 0),
      status: eq.utilisation ? `Util: ${eq.utilisation}` : 'Self-declared',
      notes: `${eq.description ? `${eq.description} · ` : ''}Category: ${eq.category} · Condition: ${eq.condition}${eq.utilisation ? ` · Utilisation: ${eq.utilisation}` : ''}`
    }))
  ];

  const filteredAuditItems = auditLedgerItems.filter((item) => {
    const matchesFilter = ledgerFilter === 'all' || item.type === ledgerFilter;
    const matchesSearch =
      item.item.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.notes.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.section.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  return (
    <div className="profile-cells space-y-6">
      {/* Toast Notification Feedback */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className={`fixed right-6 top-6 z-[90] flex items-center space-x-2 border px-4 py-3 text-sm text-white shadow-modal ${toastMessage.type === 'error'
                ? 'bg-rose-700 border-rose-500'
                : 'bg-emerald-700 border-emerald-500'
              }`}
          >
            {toastMessage.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-rose-200 shrink-0" />
            ) : (
              <CheckCircle className="w-4 h-4 text-emerald-200 shrink-0" />
            )}
            <span className="font-medium">{toastMessage.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ========================================================================= */}
      {/* 1. TOP ATTENTION NOTIFICATION BANNER (Matching BusinessActivities) */}
      {/* ========================================================================= */}
      {showAttentionBanner && (
        <div className="flex items-center justify-between border border-warning bg-warning px-3.5 py-2 text-white sm:px-4">
          <div className="flex items-center gap-2 sm:gap-2.5 text-xs sm:text-sm font-semibold select-none">
            <Bell className="w-4 h-4 shrink-0 text-white animate-pulse" />
            <span className="font-bold">Business Intelligence & Profile Management:</span>
            <span>
              {isAdmin
                ? 'Platform governance, KYC verification controls, category master, and institutional supervision.'
                : isFI
                  ? 'Accreditation, underwriting guidelines, and regulatory profile active.'
                  : 'Keep your operational machinery, balance sheet, and workforce parameters updated for instant bank credit scoring.'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowLedgerView(!showLedgerView)}
              title="Toggle Profile Audit Ledger"
              className="hidden sm:flex items-center justify-center h-7 px-2.5 rounded-lg bg-brand hover:bg-brand-hover text-white text-xs font-bold transition-colors shadow-sm cursor-pointer gap-1.5"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{showLedgerView ? 'Hide Audit View' : 'Audit View'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowAttentionBanner(false)}
              className="rounded-full p-1 text-white/80 hover:bg-white/20 hover:text-white transition-colors cursor-pointer"
              aria-label="Dismiss banner"
              title="Dismiss banner"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. ADMIN PROFILE VIEW & MANAGEMENT DASHBOARD */}
      {/* ========================================================================= */}
      {isAdmin ? (
        <div className="space-y-6">
          {/* Admin Quick Launch Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Link
              to="/admin/users"
              className="accounting-card p-5 hover:border-brand hover:shadow-md transition group block bg-white"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="w-10 h-10 rounded-lg bg-sky-50 text-brand flex items-center justify-center font-bold group-hover:bg-brand group-hover:text-white transition">
                  <Users className="w-5 h-5" />
                </div>
                <span className="text-xs font-bold text-sky-600 uppercase tracking-wider bg-sky-50 px-2 py-0.5 rounded border border-sky-100 font-mono">
                  Primary
                </span>
              </div>
              <h3 className="text-sm font-bold text-slate-900 group-hover:text-brand transition">User & KYC Management</h3>
              <p className="text-xs text-slate-500 mt-1">Review registrations, verify documents, and activate platform accounts.</p>
            </Link>

            <Link
              to="/admin/categories"
              className="accounting-card p-5 hover:border-brand hover:shadow-md transition group block bg-white"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="w-10 h-10 rounded-lg bg-brand-soft text-brand flex items-center justify-center font-bold group-hover:bg-brand group-hover:text-white transition">
                  <Layers className="w-5 h-5" />
                </div>
                <span className="text-xs font-bold text-brand uppercase tracking-wider bg-brand-soft px-2 py-0.5 rounded border border-brand-line font-mono">
                  Taxonomy
                </span>
              </div>
              <h3 className="text-sm font-bold text-slate-900 group-hover:text-brand transition">Business Sectors & Master</h3>
              <p className="text-xs text-slate-500 mt-1">Configure business types, activity categories, and opportunity tags.</p>
            </Link>

            <Link
              to="/banker"
              className="accounting-card p-5 hover:border-brand hover:shadow-md transition group block bg-white"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold group-hover:bg-emerald-600 group-hover:text-white transition">
                  <PieChart className="w-5 h-5" />
                </div>
                <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100 font-mono">
                  Pipeline
                </span>
              </div>
              <h3 className="text-sm font-bold text-slate-900 group-hover:text-emerald-600 transition">Credit Institution Panel</h3>
              <p className="text-xs text-slate-500 mt-1">Audit institutional lending portfolios and active financing applications.</p>
            </Link>

            <Link
              to="/ai-bot"
              className="accounting-card p-5 hover:border-brand hover:shadow-md transition group block bg-white"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="w-10 h-10 rounded-lg bg-brand-soft text-brand flex items-center justify-center font-bold group-hover:bg-brand group-hover:text-white transition">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <span className="text-xs font-bold text-brand uppercase tracking-wider bg-brand-soft px-2 py-0.5 rounded border border-brand-line font-mono">
                  AI Copilot
                </span>
              </div>
              <h3 className="text-sm font-bold text-slate-900 group-hover:text-brand transition">Admin AI Intelligence</h3>
              <p className="text-xs text-slate-500 mt-1">Execute platform compliance checks and review ecosystem insights.</p>
            </Link>
          </div>

          {/* Admin Credentials & Capability Controls Card */}
          <div className="accounting-card p-5 sm:p-7 border-slate-300">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-line">
              <div>
                <h2 className="text-xl sm:text-2xl font-normal text-ink font-heading flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-brand" />
                  <span>System Administration Credentials & Governance</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Authorized administrative session parameters and enterprise capability controls.
                </p>
              </div>
              <span className="px-3 py-1 rounded-lg bg-brand-soft text-brand-strong border border-brand-line text-xs font-bold font-mono self-start sm:self-auto flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                SUPERUSER ROLE
              </span>
            </div>

            <div className="ebm-form mt-4" data-title="Administrator">
              <div>
                <label className="accounting-label">Official Administrator Email</label>
                <input
                  type="text"
                  value={user?.email || '—'}
                  readOnly
                  className="accounting-input w-full bg-slate-50 font-mono font-bold"
                />
              </div>

              <div>
                <label className="accounting-label">Contact Phone Number</label>
                <input
                  type="text"
                  value={user?.phone || '—'}
                  readOnly
                  className="accounting-input w-full bg-slate-50 font-mono"
                />
              </div>

              <div>
                <label className="accounting-label">System Access Level</label>
                <input
                  type="text"
                  value="ROLE_ADMIN (Full Platform Governance & Underwriting Supervision)"
                  readOnly
                  className="accounting-input w-full bg-brand-soft text-brand-strong font-mono font-bold border-brand-line"
                />
              </div>

              <div>
                <label className="accounting-label">Account Security Status</label>
                <div className="accounting-input w-full bg-emerald-50 text-emerald-800 font-bold border-emerald-200 flex items-center gap-2 text-xs">
                  <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Active & Verified Enterprise Master Key</span>
                </div>
              </div>
            </div>

            {/* Platform Scope Checklist */}
            <div className="pt-5 mt-5 border-t border-line">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3">
                Enabled Administrative Governance Scope
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600">
                <div className="flex items-center gap-2 p-2 rounded bg-slate-50 border border-slate-200">
                  <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>SME & Financial Institution KYC Approvals & Verification</span>
                </div>
                <div className="flex items-center gap-2 p-2 rounded bg-slate-50 border border-slate-200">
                  <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Business Sector & Subsector Taxonomy Master Data CRUD</span>
                </div>
                <div className="flex items-center gap-2 p-2 rounded bg-slate-50 border border-slate-200">
                  <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Institutional Financing Opportunity & Grant Supervision</span>
                </div>
                <div className="flex items-center gap-2 p-2 rounded bg-slate-50 border border-slate-200">
                  <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Cross-Platform AI Financial Statement & Underwriting Audits</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : isFI ? (

        /* ========================================================================= */
        /* 3. FINANCIAL INSTITUTION PROFILE (Accounting Style) */
        /* ========================================================================= */
        <div className="space-y-6">
          <div className="accounting-card p-5 sm:p-7 border-slate-300">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-line">
              <div>
                <h2 className="text-xl sm:text-2xl font-normal text-ink font-heading flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-brand" />
                  <span>Financial Institution Accreditation & Profile</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Official registration credentials, underwriting scope, and regulatory license parameters.
                </p>
              </div>
              <div className="flex items-center gap-2 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={handleSaveProfile}
                  disabled={saving}
                  className="accounting-btn-primary"
                >
                  <Check className="w-4 h-4" />
                  <span>{saving ? 'Saving...' : 'Save Institution Profile'}</span>
                </button>
              </div>
            </div>

            <form onSubmit={handleSaveProfile} className="pt-4 space-y-4">
              <div className="ebm-form" data-title="Institution">
                <div>
                  <label className="accounting-label">
                    Institution Name <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={fiForm.institutionName}
                    onChange={(e) => setFiForm({ ...fiForm, institutionName: e.target.value })}
                    placeholder="e.g. Bank of Kigali Plc / Inkomoko MFI"
                    required
                    className="accounting-input w-full font-bold"
                  />
                </div>

                <div>
                  <label className="accounting-label">
                    Representative / Lead Officer Name <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={fiForm.representativeName}
                    onChange={(e) => setFiForm({ ...fiForm, representativeName: e.target.value })}
                    placeholder="e.g. Jean Damascene Hakizimana"
                    required
                    className="accounting-input w-full"
                  />
                </div>

                <div>
                  <label className="accounting-label">
                    Institution Category <span className="text-rose-600">*</span>
                  </label>
                  <select
                    value={fiForm.category}
                    onChange={(e) => setFiForm({ ...fiForm, category: e.target.value })}
                    className="accounting-select w-full"
                  >
                    <option value="Commercial Bank">Commercial Bank</option>
                    <option value="Microfinance Institution (MFI)">Microfinance Institution (MFI)</option>
                    <option value="SACCO / Credit Union">SACCO / Credit Union</option>
                    <option value="Development Bank">Development Bank</option>
                    <option value="Fintech & Alternative Lender">Fintech & Alternative Lender</option>
                  </select>
                </div>

                <div>
                  <label className="accounting-label">Operating Scope / Territory</label>
                  <select
                    value={fiForm.operatingScope}
                    onChange={(e) => setFiForm({ ...fiForm, operatingScope: e.target.value })}
                    className="accounting-select w-full"
                  >
                    <option value="National (Rwanda)">National (Rwanda)</option>
                    <option value="Regional (East Africa)">Regional (East Africa)</option>
                    <option value="Kigali Urban District">Kigali Urban District</option>
                    <option value="Rural Provinces">Rural Provinces</option>
                  </select>
                </div>

                <div>
                  <label className="accounting-label">Central Bank (BNR) License Number</label>
                  <input
                    type="text"
                    value={fiForm.licenseNumber}
                    onChange={(e) => setFiForm({ ...fiForm, licenseNumber: e.target.value })}
                    placeholder="e.g. BNR/MFI/LIC/2024-092"
                    className="accounting-input w-full font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="accounting-label">Official Website URL</label>
                  <input
                    type="text"
                    value={fiForm.website}
                    onChange={(e) => setFiForm({ ...fiForm, website: e.target.value })}
                    placeholder="https://www.institution.rw"
                    className="accounting-input w-full"
                  />
                </div>

                <div>
                  <label className="accounting-label">Official Registered Email</label>
                  <input
                    type="email"
                    value={fiForm.email}
                    onChange={(e) => setFiForm({ ...fiForm, email: e.target.value })}
                    placeholder="credit@institution.rw"
                    className="accounting-input w-full"
                  />
                </div>

                <div>
                  <label className="accounting-label">Institutional Contact Phone</label>
                  <input
                    type="text"
                    value={fiForm.phone}
                    onChange={(e) => setFiForm({ ...fiForm, phone: e.target.value })}
                    placeholder="+250 788 000 000"
                    className="accounting-input w-full font-mono"
                  />
                </div>

                <div>
                  <label className="accounting-label">Accreditation Status</label>
                  <div
                    className={`accounting-input w-full font-bold flex items-center gap-2 text-xs ${user?.is_approved
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}
                  >
                    {user?.is_approved ? <CheckCircle className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
                    <span>{user?.is_approved ? 'Approved lending partner' : 'Awaiting admin approval'}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-line">
                <button
                  type="submit"
                  disabled={saving}
                  className="accounting-btn-primary"
                >
                  <Check className="w-4 h-4" />
                  <span>{saving ? 'Saving...' : 'Save Profile'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="accounting-btn-secondary"
                >
                  <X className="w-4 h-4" />
                  <span>Discard</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : (

        /* ========================================================================= */
        /* 4. SME BUSINESS PROFILE (Full Redesign Matching BusinessActivities.tsx) */
        /* ========================================================================= */
        <div className="space-y-6">
          {/* ===== Snapshot ===== */}
          <section className="cell-panel">
            <div className="cell-title">
              <h2>Business snapshot</h2>
              <small>{smeForm.businessName || 'Your enterprise'}</small>
            </div>
            <div className="cell-stats">
              <div>
                <div className="stat-head"><Coins className="h-4 w-4" /> Total assets</div>
                <div className="stat-value !text-lg xl:!text-2xl 2xl:!text-3xl">{formatRWF(totalAssets)}</div>
                <div className="stat-hint">Generated from your records</div>
              </div>
              <div>
                <div className="stat-head"><TrendingUp className="h-4 w-4" /> Owner net equity</div>
                <div className="stat-value !text-lg text-success xl:!text-2xl 2xl:!text-3xl">{formatRWF(ownerCapital)}</div>
                <div className="stat-hint">Assets minus debts</div>
              </div>
              <div>
                <div className="stat-head"><Cpu className="h-4 w-4" /> Machinery value</div>
                <div className="stat-value !text-lg text-brand xl:!text-2xl 2xl:!text-3xl">{formatRWF(equipmentBookValue)}</div>
                <div className="stat-hint">Value after wear · {smeForm.equipments.length} items</div>
              </div>
              <div>
                <div className="stat-head"><Users className="h-4 w-4" /> Workforce</div>
                <div className="stat-value">{totalEmployees}</div>
                <div className="stat-hint">People employed</div>
              </div>
            </div>
          </section>

          {/* ===== Profile editor ===== */}
          <div className="relative">
            <div className="cell-panel relative z-0 p-5 sm:p-7">
              <div className="-mx-5 -mt-5 mb-6 sm:-mx-7 sm:-mt-7">
                {/* Title bar */}
                <div className="flex flex-col items-stretch bg-brand-strong text-white lg:flex-row">
                  <div className="flex flex-1 items-center gap-3 px-5 py-4">
                    <span className="flex size-10 shrink-0 items-center justify-center bg-white/15 [&_svg]:size-5">
                      {tabsConfig.find((t) => t.id === activeTab)?.icon}
                    </span>
                    <div className="min-w-0">
                      <h2 className="truncate text-lg font-bold !text-white sm:text-xl">
                        {activeTab === 'general' && 'Identity & location'}
                        {activeTab === 'equipment' && 'Machinery & equipment'}
                        {activeTab === 'balance' && 'Balance sheet & capital'}
                        {activeTab === 'workforce' && 'Workforce & payroll'}
                        {activeTab === 'strategy' && 'Strategy & readiness'}
                      </h2>
                      <p className="truncate text-sm text-white/80">
                        {activeTab === 'general' && 'Legal registration, contact details and administrative location.'}
                        {activeTab === 'equipment' && 'Machinery, purchase date, service life and value after wear.'}
                        {activeTab === 'balance' && 'Built automatically from your activities, stock, equipment and loans.'}
                        {activeTab === 'workforce' && 'Staff numbers, payroll commitments and key roles.'}
                        {activeTab === 'strategy' && 'Market position, digital maturity and growth targets.'}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setShowLedgerView(!showLedgerView)}
                      className="cell-btn cell-btn-dark border-l border-white/40"
                    >
                      <FileText /> {showLedgerView ? 'Hide audit' : 'Audit ledger'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSaveProfile()}
                      disabled={saving}
                      className="cell-btn cell-btn-success border-l border-white/40 disabled:opacity-60"
                    >
                      <Check /> {saving ? 'Saving…' : 'Save profile'}
                    </button>
                  </div>
                </div>

                {/* Section tabs as cells */}
                <div className="no-scrollbar grid grid-flow-col overflow-x-auto border-b border-slate-400 bg-white">
                  {tabsConfig.map((tab) => {
                    const isActive = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={`flex min-h-12 items-center justify-center gap-2 whitespace-nowrap border-r border-slate-300 px-4 text-sm font-semibold transition last:border-r-0 ${
                          isActive ? 'bg-brand text-white' : 'text-slate-700 hover:bg-brand-soft hover:text-brand-strong'
                        }`}
                      >
                        <span className={isActive ? 'text-white' : 'text-brand'}>{tab.icon}</span>
                        {tab.label}
                        <span className={`min-w-[1.5rem] px-1.5 py-0.5 text-center font-mono text-xs font-bold ${isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'}`}>
                          {tab.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
              {/* Top 3 Solid Cyan Select Dropdowns (Matching BusinessActivities Layout) */}
              <div className="pt-3 pb-2">
                <div className="ebm-form mb-4" data-title="Profile">
                  <div>
                    <label className="accounting-label">Profile Intelligence Section</label>
                    <select
                      value={activeTab}
                      onChange={(e) => setActiveTab(e.target.value as ProfileTab)}
                      className="accounting-select w-full"
                    >
                      <option value="general">1. General & Location Registry</option>
                      <option value="equipment">2. Machinery & Equipment Assets</option>
                      <option value="balance">3. Balance Sheet & Capital Structure</option>
                      <option value="workforce">4. Workforce & Monthly Payroll</option>
                      <option value="strategy">5. Strategy & AI Categorization</option>
                    </select>
                  </div>

                  <div>
                    <label className="accounting-label">Business Sector / Classification</label>
                    <select
                      value={smeForm.businessType}
                      onChange={(e) => setSmeForm({ ...smeForm, businessType: e.target.value, businessSubType: '' })}
                      className="accounting-select w-full"
                    >
                      <option value="">-- Select Registered Sector --</option>
                      {availableCategories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                      {smeForm.businessType && !availableCategories.includes(smeForm.businessType) && (
                        <option value={smeForm.businessType}>{smeForm.businessType}</option>
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="accounting-label">Account Verification Status</label>
                    <div
                      className={`accounting-input w-full flex items-center gap-2 text-xs font-bold ${user?.is_approved
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                    >
                      {user?.is_approved ? (
                        <CheckCircle className="w-4 h-4 shrink-0" />
                      ) : (
                        <AlertCircle className="w-4 h-4 shrink-0" />
                      )}
                      <span>
                        {user?.is_approved
                          ? 'Approved by Elevata admin'
                          : user?.isVerified
                            ? 'Email verified — awaiting admin approval'
                            : 'Not verified yet'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* ===================================================================== */}
              {/* TAB 1: GENERAL & LOCATION FORM */}
              {/* ===================================================================== */}
              {activeTab === 'general' && (
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div className="ebm-form" data-title="Identity, contact & location">
                    {/* Column 1: Identity */}
                    <div className="space-y-3">
                      <div>
                        <label className="accounting-label">
                          Enterprise Registered Name <span className="text-rose-600">*</span>
                        </label>
                        <input
                          type="text"
                          value={smeForm.businessName}
                          onChange={(e) => setSmeForm({ ...smeForm, businessName: e.target.value })}
                          placeholder="e.g. Kigali Grain Processors Ltd"
                          required
                          className="accounting-input w-full font-bold"
                        />
                      </div>

                      <div>
                        <label className="accounting-label">
                          Owner / Managing Director <span className="text-rose-600">*</span>
                        </label>
                        <input
                          type="text"
                          value={smeForm.ownerName}
                          onChange={(e) => setSmeForm({ ...smeForm, ownerName: e.target.value })}
                          placeholder="e.g. Patrick Mugabo"
                          required
                          className="accounting-input w-full"
                        />
                      </div>

                      <div>
                        <label className="accounting-label">Primary Sector Category</label>
                        <select
                          value={smeForm.businessType}
                          onChange={(e) => setSmeForm({ ...smeForm, businessType: e.target.value, businessSubType: '' })}
                          className="accounting-select w-full"
                        >
                          <option value="">-- Choose Industry Sector --</option>
                          {availableCategories.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                          {smeForm.businessType && !availableCategories.includes(smeForm.businessType) && (
                            <option value={smeForm.businessType}>{smeForm.businessType} (no longer offered)</option>
                          )}
                        </select>
                        {template.subTypes.length > 0 && (
                          <>
                            <label className="accounting-label mt-2">What exactly does the business do?</label>
                            <select
                              value={smeForm.businessSubType}
                              onChange={(e) => setSmeForm({ ...smeForm, businessSubType: e.target.value })}
                              className="accounting-select w-full"
                            >
                              <option value="">Something else / not listed</option>
                              {template.subTypes.map((st) => (
                                <option key={st.key} value={st.key}>
                                  {st.label}
                                </option>
                              ))}
                            </select>
                          </>
                        )}
                        <p className="mt-1 text-xs text-slate-500">
                          {template.revenueModelLabel && <span className="font-semibold text-slate-700">{template.revenueModelLabel}. </span>}
                          {template.description}
                          {initialSmeData &&
                            (smeForm.businessType !== initialSmeData.businessType || smeForm.businessSubType !== initialSmeData.businessSubType) &&
                            ' Saving changes the wording, journals, expense categories and report highlights across your workspace.'}
                        </p>
                      </div>
                    </div>

                    {/* Column 2: Contact Details */}
                    <div className="space-y-3">
                      <div>
                        <label className="accounting-label">Official Registered Email</label>
                        <input
                          type="email"
                          value={smeForm.email}
                          readOnly
                          className="accounting-input w-full bg-slate-50 text-slate-600"
                        />
                      </div>

                      <div>
                        <label className="accounting-label">
                          Primary Contact Phone <span className="text-rose-600">*</span>
                        </label>
                        <input
                          type="text"
                          value={smeForm.phone}
                          onChange={(e) => setSmeForm({ ...smeForm, phone: e.target.value })}
                          placeholder="+250 788 123 456"
                          required
                          className="accounting-input w-full font-mono"
                        />
                      </div>

                      <div>
                        <label className="accounting-label">Province & District</label>
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            placeholder="Province (e.g. Kigali)"
                            value={smeForm.province}
                            onChange={(e) => setSmeForm({ ...smeForm, province: e.target.value })}
                            className="accounting-input w-full"
                          />
                          <input
                            type="text"
                            placeholder="District (e.g. Nyarugenge)"
                            value={smeForm.district}
                            onChange={(e) => setSmeForm({ ...smeForm, district: e.target.value })}
                            className="accounting-input w-full"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Column 3: Local Administrative Units */}
                    <div className="space-y-3">
                      <div>
                        <label className="accounting-label">Sector, Cell, Village</label>
                        <div className="grid grid-cols-3 gap-2">
                          <input
                            type="text"
                            placeholder="Sector"
                            value={smeForm.sector}
                            onChange={(e) => setSmeForm({ ...smeForm, sector: e.target.value })}
                            className="accounting-input w-full"
                          />
                          <input
                            type="text"
                            placeholder="Cell"
                            value={smeForm.cell}
                            onChange={(e) => setSmeForm({ ...smeForm, cell: e.target.value })}
                            className="accounting-input w-full"
                          />
                          <input
                            type="text"
                            placeholder="Village"
                            value={smeForm.village}
                            onChange={(e) => setSmeForm({ ...smeForm, village: e.target.value })}
                            className="accounting-input w-full"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="accounting-label">Landmark / Known Place Location</label>
                        <input
                          type="text"
                          value={smeForm.knownPlace}
                          onChange={(e) => setSmeForm({ ...smeForm, knownPlace: e.target.value })}
                          placeholder="e.g. Near CHUK Hospital or Opposite Market Hub"
                          className="accounting-input w-full"
                        />
                      </div>

                      <div>
                        <label className="accounting-label">GPS Coordinates (Latitude, Longitude)</label>
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            placeholder="Latitude (-1.9441)"
                            value={smeForm.latitude}
                            onChange={(e) => setSmeForm({ ...smeForm, latitude: e.target.value })}
                            className="accounting-input w-full font-mono text-xs"
                          />
                          <input
                            type="text"
                            placeholder="Longitude (30.0619)"
                            value={smeForm.longitude}
                            onChange={(e) => setSmeForm({ ...smeForm, longitude: e.target.value })}
                            className="accounting-input w-full font-mono text-xs"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Primary Products and Services Memo */}
                  <div className="ebm-form" data-title="Offerings">
                    <label className="accounting-label">Primary Product Offerings & Value Proposition</label>
                    <textarea
                      rows={2}
                      value={smeForm.primaryProducts}
                      onChange={(e) => setSmeForm({ ...smeForm, primaryProducts: e.target.value })}
                      placeholder="Outline your primary product lines, commercial services, distribution reach, or retail catalogs..."
                      className="accounting-textarea w-full"
                    />
                  </div>

                  {template.profileFields.length > 0 && (
                    <div className="pt-1">
                      <label className="accounting-label font-bold text-slate-800">
                        {smeForm.businessType || 'Business'} details
                      </label>
                      <p className="text-xs text-slate-500 mb-2">Used for the report highlights for this kind of business.</p>
                      <div className="ebm-form" data-title="Sector details">
                        {template.profileFields.map((field) => (
                          <div key={field.key}>
                            <label className="accounting-label">
                              {field.label}
                              {field.unit ? ` (${field.unit})` : ''}
                            </label>
                            <input
                              type={field.type === 'number' ? 'number' : 'text'}
                              min={field.type === 'number' ? 0 : undefined}
                              step={field.type === 'number' ? 'any' : undefined}
                              value={smeForm.sectorDetails[field.key] ?? ''}
                              onChange={(e) => setSectorDetail(field.key, e.target.value)}
                              placeholder={field.placeholder}
                              className="accounting-input w-full"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Bottom Actions Bar */}
                  <div className="ebm-totalbar flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-500 uppercase font-semibold">Registered Entity:</span>
                      <span className="text-sm font-bold text-slate-800">{smeForm.businessName || 'New Enterprise Profile'}</span>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-auto">
                      <button
                        type="submit"
                        disabled={saving}
                        className="accounting-btn-primary"
                      >
                        <Check className="w-4 h-4" />
                        <span>{saving ? 'Saving...' : 'Save General Info'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleCancelEdit}
                        className="accounting-btn-secondary"
                      >
                        <X className="w-4 h-4" />
                        <span>Reset</span>
                      </button>
                    </div>
                  </div>
                </form>
              )}

              {/* ===================================================================== */}
              {/* TAB 2: MACHINERY & EQUIPMENT LEDGER FORM */}
              {/* ===================================================================== */}
              {activeTab === 'equipment' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <label className="accounting-label font-bold text-slate-800">
                        Operational Machinery, Tools & Tangible Assets Ledger
                      </label>
                      <p className="text-xs text-slate-500">
                        Total Asset Valuation: <strong className="text-slate-900 font-mono">{formatRWF(totalEquipmentsValue)}</strong> ({smeForm.equipments.length} units registered)
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleAddEquipment}
                      className="text-xs font-semibold text-info hover:text-info-hover flex items-center gap-1 cursor-pointer bg-sky-50 px-3 py-1.5 rounded-lg border border-sky-200"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Equipment Line</span>
                    </button>
                  </div>

                  {/* Accounting Ledger Grid for Machinery */}
                  <div className="ebm-table overflow-x-auto">
                    <table className="w-full min-w-[1390px] text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-100 text-body font-bold border-b border-slate-300 text-xs uppercase tracking-wider">
                          <th className="py-2.5 px-3 w-10 text-center">#</th>
                          <th className="py-2.5 px-3 min-w-[190px]">Machine / Equipment Name</th>
                          <th className="py-2.5 px-3 w-40">Asset Category</th>
                          <th className="py-2.5 px-3 min-w-[170px]">Description &amp; Specs</th>
                          <th className="py-2.5 px-3 w-28 text-center">Utilisation</th>
                          <th className="py-2.5 px-3 w-36">Operating Condition</th>
                          <th className="py-2.5 px-3 w-36">Bought on</th>
                          <th className="py-2.5 px-3 w-24 text-center">Service life (yrs)</th>
                          <th className="py-2.5 px-3 w-36 text-right">Purchase cost (FRW)</th>
                          <th className="py-2.5 px-3 w-36 text-right">Value now (FRW)</th>
                          <th className="py-2.5 px-3 w-36 text-center">Maintenance</th>
                          <th className="py-2.5 px-3 w-14 text-center">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line bg-white">
                        {smeForm.equipments.length === 0 ? (
                          <tr>
                            <td colSpan={12} className="py-8 text-center text-slate-400">
                              <Cpu className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                              <p className="font-semibold text-xs text-slate-600">No machinery or operational assets added yet</p>
                              <p className="text-xs mt-0.5">Click "Add Equipment Line" above to record production tools, transport units, or computers.</p>
                            </td>
                          </tr>
                        ) : (
                          smeForm.equipments.map((eq, idx) => {
                            const val = valueEquipment(eq);
                            const history = maintenance.get(eq.id) || [];
                            const historyTotal = history.reduce((sum, r) => sum + r.amount, 0);
                            const nextDue = nextServiceDue(history);
                            const overdue = !!nextDue && new Date(nextDue) < new Date();
                            const isOpen = openHistoryId === eq.id;
                            return (
                            <React.Fragment key={eq.id}>
                            <tr className={isOpen ? 'bg-info-soft/60' : 'hover:bg-slate-50/70'}>
                              <td className="py-2 px-3 text-center font-mono text-slate-400 font-bold">{idx + 1}</td>
                              <td className="py-2 px-2">
                                <input
                                  type="text"
                                  value={eq.name}
                                  onChange={(e) => handleEquipmentChange(eq.id, 'name', e.target.value)}
                                  placeholder="e.g. Industrial Grain Milling Unit"
                                  className="accounting-input w-full !h-8 !min-h-8 text-xs font-semibold"
                                />
                              </td>
                              <td className="py-2 px-2">
                                <select
                                  value={eq.category}
                                  onChange={(e) => handleEquipmentChange(eq.id, 'category', e.target.value)}
                                  className="accounting-select w-full !h-8 !min-h-8 text-xs"
                                >
                                  {equipmentCategories.map((cat) => (
                                    <option key={cat} value={cat}>
                                      {cat}
                                    </option>
                                  ))}
                                  {eq.category && !equipmentCategories.includes(eq.category) && (
                                    <option value={eq.category}>{eq.category}</option>
                                  )}
                                </select>
                              </td>
                              <td className="py-2 px-2">
                                <input
                                  type="text"
                                  value={eq.description || ''}
                                  onChange={(e) => handleEquipmentChange(eq.id, 'description', e.target.value)}
                                  placeholder="Model, capacity, specs..."
                                  className="accounting-input w-full !h-8 !min-h-8 text-xs font-normal"
                                />
                              </td>
                              <td className="py-2 px-2">
                                <input
                                  type="text"
                                  value={eq.utilisation || ''}
                                  onChange={(e) => handleEquipmentChange(eq.id, 'utilisation', e.target.value)}
                                  placeholder="e.g. 85% or Daily"
                                  className="accounting-input w-full !h-8 !min-h-8 text-xs font-mono text-center font-semibold"
                                  list="equipment-utilisation-presets"
                                />
                              </td>
                              <td className="py-2 px-2">
                                <select
                                  value={eq.condition}
                                  onChange={(e) => handleEquipmentChange(eq.id, 'condition', e.target.value)}
                                  className="accounting-select w-full !h-8 !min-h-8 text-xs font-medium"
                                >
                                  {EQUIPMENT_CONDITIONS.map((cond) => (
                                    <option key={cond} value={cond}>
                                      {cond}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="py-2 px-2">
                                <input
                                  type="date"
                                  value={eq.acquiredOn || ''}
                                  max={toLocalInputDate()}
                                  onChange={(e) => handleEquipmentChange(eq.id, 'acquiredOn', e.target.value)}
                                  className={`accounting-input w-full !h-8 !min-h-8 text-xs font-mono ${eq.acquiredOn ? '' : '!border-warning'}`}
                                  title="Date the item was bought or started being used"
                                />
                              </td>
                              <td className="py-2 px-2">
                                <input
                                  type="number"
                                  min="1"
                                  max="50"
                                  value={eq.usefulLifeYears || ''}
                                  onChange={(e) => handleEquipmentChange(eq.id, 'usefulLifeYears', Number(e.target.value) || undefined)}
                                  placeholder={String(suggestedLife(eq.category))}
                                  className={`accounting-input w-full !h-8 !min-h-8 text-xs font-mono text-center font-bold ${eq.usefulLifeYears ? '' : '!border-warning'}`}
                                  title="How many years you expect to use it before replacing it"
                                />
                              </td>
                              <td className="py-2 px-2">
                                <input
                                  type="number"
                                  value={eq.value || ''}
                                  onChange={(e) => handleEquipmentChange(eq.id, 'value', Number(e.target.value) || 0)}
                                  placeholder="0"
                                  className="accounting-input w-full !h-8 !min-h-8 text-xs font-mono text-right font-bold"
                                />
                              </td>
                              <td className="py-2 px-3 text-right">
                                <div className="font-mono font-bold text-ink">{formatRWF(val.bookValue)}</div>
                                <div
                                  className={`text-xs ${
                                    val.status === 'In service' ? 'text-slate-500' : val.status === 'Needs service life' ? 'text-warning' : 'text-danger'
                                  }`}
                                >
                                  {val.status === 'In service' ? `${val.yearsLeft} yrs left` : val.status}
                                </div>
                              </td>
                              <td className="py-2 px-2 text-center">
                                <button
                                  type="button"
                                  onClick={() => setOpenHistoryId(isOpen ? null : eq.id)}
                                  className={`cell-btn cell-btn-sm w-full ${history.length ? 'cell-btn-primary' : 'cell-btn-dark'}`}
                                  title="Show maintenance history"
                                >
                                  <Wrench /> {history.length} {history.length === 1 ? 'record' : 'records'}
                                </button>
                                {nextDue && (
                                  <div className={`mt-0.5 text-xs font-semibold ${overdue ? 'text-danger' : 'text-slate-500'}`}>
                                    {overdue ? 'Service overdue' : 'Next'}: {new Date(nextDue).toLocaleDateString()}
                                  </div>
                                )}
                              </td>
                              <td className="py-2 px-3 text-center">
                                <button
                                  type="button"
                                  onClick={() => handleRemoveEquipment(eq.id)}
                                  className="p-1 text-slate-400 hover:text-rose-600 rounded transition cursor-pointer"
                                  title="Delete equipment row"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                            {isOpen && (
                              <tr>
                                <td colSpan={12} className="bg-info-soft/40 px-4 py-3">
                                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                    <span className="text-xs font-bold uppercase tracking-wider text-info-ink">
                                      Maintenance history — {eq.name || 'this item'}
                                    </span>
                                    <span className="text-xs text-slate-600">
                                      {history.length} record{history.length === 1 ? '' : 's'} · total spent{' '}
                                      <strong className="font-mono text-ink">{formatRWF(historyTotal)}</strong>
                                    </span>
                                  </div>
                                  {history.length === 0 ? (
                                    <p className="text-xs text-slate-600">
                                      No maintenance recorded yet. In Business Activities → Cash Out, choose
                                      <strong> Machine / equipment maintenance</strong> and select this item.
                                    </p>
                                  ) : (
                                    <table className="cell-table bg-white text-xs">
                                      <thead>
                                        <tr>
                                          <th>Date</th>
                                          <th>Work done</th>
                                          <th>Done by</th>
                                          <th>Paid with</th>
                                          <th>Next service</th>
                                          <th className="text-right">Amount</th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {history.map((r) => (
                                          <tr key={r.id}>
                                            <td className="whitespace-nowrap font-mono">{new Date(r.date).toLocaleDateString()}</td>
                                            <td>{r.maintenanceWork}</td>
                                            <td>{r.serviceProvider || '—'}</td>
                                            <td>{r.paymentMethod || '—'}</td>
                                            <td className="whitespace-nowrap font-mono">{r.nextServiceDate ? new Date(r.nextServiceDate).toLocaleDateString() : '—'}</td>
                                            <td className="whitespace-nowrap text-right font-mono font-semibold">{formatRWF(r.amount)}</td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  )}
                                </td>
                              </tr>
                            )}
                            </React.Fragment>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                    <datalist id="equipment-utilisation-presets">
                      <option value="100% (Continuous)" />
                      <option value="85% (High Daily)" />
                      <option value="70% (Standard)" />
                      <option value="50% (Part-time)" />
                      <option value="25% (Standby)" />
                      <option value="Seasonal / Periodic" />
                    </datalist>
                  </div>
                  <p className="text-xs text-slate-500">
                    <strong>Value now</strong> = purchase cost spread evenly over the service life (straight-line depreciation). It feeds the
                    machinery line of your balance sheet. Items marked <em>Decommissioned</em> are written off.
                  </p>

                  {/* Bottom Total & Actions Bar */}
                  <div className="ebm-totalbar flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-500 uppercase font-semibold">Purchase cost:</span>
                      <span className="text-lg font-bold font-mono text-brand-strong">{formatRWF(totalEquipmentsValue)}</span>
                      <span className="text-xs text-slate-500 uppercase font-semibold">· Value now:</span>
                      <span className="text-lg font-bold font-mono text-success">{formatRWF(equipmentBookValue)}</span>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-auto">
                      <button
                        type="button"
                        onClick={() => handleSaveProfile()}
                        disabled={saving}
                        className="accounting-btn-primary"
                      >
                        <Check className="w-4 h-4" />
                        <span>{saving ? 'Saving...' : 'Save Equipment Ledger'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleCancelEdit}
                        className="accounting-btn-secondary"
                      >
                        <X className="w-4 h-4" />
                        <span>Reset</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* ===================================================================== */}
              {/* TAB 3: BALANCE SHEET & CAPITAL STRUCTURE */}
              {/* ===================================================================== */}
              {activeTab === 'balance' && (
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  {/* How it is built */}
                  <div className="flex items-start gap-3 border border-brand-line border-l-4 border-l-brand bg-brand-soft px-4 py-3 text-sm text-brand-strong">
                    <Coins className="mt-0.5 h-4 w-4 shrink-0" />
                    <p>
                      Elevata builds this balance sheet for you from your <strong>business activities</strong> (sales, purchases, cash in/out),
                      your <strong>stock</strong>, your <strong>machinery &amp; equipment</strong> and your <strong>Elevata loans</strong>. You
                      only enter the cash you had before you started recording. Figures as of{' '}
                      <strong className="font-mono">{balanceSheet.asOf.toLocaleDateString()}</strong>.
                    </p>
                  </div>

                  {balanceSheet.warnings.length > 0 && (
                    <div className="border border-warning-line border-l-4 border-l-warning bg-warning-soft px-4 py-3 text-sm text-warning-ink">
                      <div className="mb-1 flex items-center gap-1.5 font-semibold">
                        <AlertCircle className="h-4 w-4" /> To make it more accurate
                      </div>
                      <ul className="list-disc space-y-0.5 pl-5">
                        {balanceSheet.warnings.map((w) => (
                          <li key={w}>{w}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                    {/* ASSETS */}
                    <section className="cell-panel">
                      <div className="cell-title">
                        <h3>What the business owns</h3>
                        <small className="font-mono">{formatRWF(balanceSheet.assets.total)}</small>
                      </div>
                      <table className="cell-table">
                        <tbody>
                          <tr className="!bg-surface"><td colSpan={2} className="text-xs font-bold uppercase tracking-wider text-slate-500">Current assets</td></tr>
                          {balanceSheet.assets.current.map((l) => (
                            <tr key={l.label}>
                              <td>
                                <div className="font-medium">{l.label}</div>
                                {l.hint && <div className="text-xs text-slate-500">{l.hint}</div>}
                              </td>
                              <td className={`w-40 whitespace-nowrap text-right font-mono ${l.amount < 0 ? 'text-danger' : ''}`}>{formatRWF(l.amount)}</td>
                            </tr>
                          ))}
                          <tr className="!bg-brand-soft"><td className="font-semibold">Total current assets</td><td className="text-right font-mono font-semibold">{formatRWF(balanceSheet.assets.totalCurrent)}</td></tr>
                          <tr className="!bg-surface"><td colSpan={2} className="text-xs font-bold uppercase tracking-wider text-slate-500">Fixed assets</td></tr>
                          {balanceSheet.assets.nonCurrent.map((l) => (
                            <tr key={l.label}>
                              <td>
                                <div className="font-medium">{l.label}</div>
                                {l.hint && <div className="text-xs text-slate-500">{l.hint}</div>}
                              </td>
                              <td className={`w-40 whitespace-nowrap text-right font-mono ${l.amount < 0 ? 'text-danger' : ''}`}>
                                {l.amount < 0 ? `(${formatRWF(Math.abs(l.amount))})` : formatRWF(l.amount)}
                              </td>
                            </tr>
                          ))}
                          <tr className="!bg-brand-soft"><td className="font-semibold">Total fixed assets</td><td className="text-right font-mono font-semibold">{formatRWF(balanceSheet.assets.totalNonCurrent)}</td></tr>
                          <tr className="!bg-brand !text-white"><td className="font-bold">TOTAL ASSETS</td><td className="text-right font-mono font-bold">{formatRWF(balanceSheet.assets.total)}</td></tr>
                        </tbody>
                      </table>
                    </section>

                    {/* LIABILITIES + EQUITY */}
                    <section className="cell-panel">
                      <div className="cell-title">
                        <h3>What the business owes &amp; owner&apos;s equity</h3>
                        <small className="font-mono">{formatRWF(balanceSheet.liabilities.total + balanceSheet.equity.total)}</small>
                      </div>
                      <table className="cell-table">
                        <tbody>
                          <tr className="!bg-surface"><td colSpan={2} className="text-xs font-bold uppercase tracking-wider text-slate-500">Current liabilities</td></tr>
                          {balanceSheet.liabilities.current.map((l) => (
                            <tr key={l.label}>
                              <td>
                                <div className="font-medium">{l.label}</div>
                                {l.hint && <div className="text-xs text-slate-500">{l.hint}</div>}
                              </td>
                              <td className="w-40 whitespace-nowrap text-right font-mono">{formatRWF(l.amount)}</td>
                            </tr>
                          ))}
                          <tr className="!bg-surface"><td colSpan={2} className="text-xs font-bold uppercase tracking-wider text-slate-500">Long-term liabilities</td></tr>
                          {balanceSheet.liabilities.nonCurrent.map((l) => (
                            <tr key={l.label}>
                              <td>
                                <div className="font-medium">{l.label}</div>
                                {l.hint && <div className="text-xs text-slate-500">{l.hint}</div>}
                              </td>
                              <td className="w-40 whitespace-nowrap text-right font-mono">{formatRWF(l.amount)}</td>
                            </tr>
                          ))}
                          <tr className="!bg-danger-soft"><td className="font-semibold">Total liabilities</td><td className="text-right font-mono font-semibold text-danger">{formatRWF(balanceSheet.liabilities.total)}</td></tr>
                          <tr className="!bg-surface"><td colSpan={2} className="text-xs font-bold uppercase tracking-wider text-slate-500">Owner&apos;s equity</td></tr>
                          {balanceSheet.equity.lines.map((l) => (
                            <tr key={l.label}>
                              <td>
                                <div className="font-medium">{l.label}</div>
                                {l.hint && <div className="text-xs text-slate-500">{l.hint}</div>}
                              </td>
                              <td className={`w-40 whitespace-nowrap text-right font-mono ${l.amount < 0 ? 'text-danger' : ''}`}>
                                {l.amount < 0 ? `(${formatRWF(Math.abs(l.amount))})` : formatRWF(l.amount)}
                              </td>
                            </tr>
                          ))}
                          <tr className="!bg-success-soft"><td className="font-semibold">Total owner&apos;s equity</td><td className={`text-right font-mono font-semibold ${balanceSheet.equity.total < 0 ? 'text-danger' : 'text-success'}`}>{formatRWF(balanceSheet.equity.total)}</td></tr>
                          <tr className="!bg-brand !text-white"><td className="font-bold">TOTAL LIABILITIES + EQUITY</td><td className="text-right font-mono font-bold">{formatRWF(balanceSheet.liabilities.total + balanceSheet.equity.total)}</td></tr>
                        </tbody>
                      </table>
                    </section>
                  </div>

                  {/* Loans feeding the sheet */}
                  {balanceSheet.loans.length > 0 && (
                    <section className="cell-panel">
                      <div className="cell-title"><h3>Elevata loans included</h3><small>Principal only — interest paid is an expense</small></div>
                      <div className="overflow-x-auto">
                        <table className="cell-table min-w-[720px]">
                          <thead>
                            <tr>
                              <th>Loan</th>
                              <th className="text-right">Borrowed</th>
                              <th className="text-right">Paid so far</th>
                              <th className="text-right">Of which interest</th>
                              <th className="text-right">Principal still owed</th>
                            </tr>
                          </thead>
                          <tbody>
                            {balanceSheet.loans.map((l) => (
                              <tr key={l.id}>
                                <td><div className="font-semibold">{l.title}</div><div className="text-xs text-slate-500">{l.lender}</div></td>
                                <td className="text-right font-mono">{formatRWF(l.principal)}</td>
                                <td className="text-right font-mono text-success">{formatRWF(l.paid)}</td>
                                <td className="text-right font-mono text-warning">{formatRWF(l.interestPaid)}</td>
                                <td className="text-right font-mono font-semibold">{formatRWF(l.outstanding)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </section>
                  )}

                  {/* The few inputs the owner still gives */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4 pt-1">
                    <div>
                      <label className="accounting-label">Cash before using Elevata (FRW)</label>
                      <input
                        type="number"
                        value={smeForm.openingBalance || ''}
                        onChange={(e) => setSmeForm({ ...smeForm, openingBalance: Number(e.target.value) || 0 })}
                        placeholder="e.g. 2500000"
                        className="accounting-input w-full font-mono font-bold text-slate-900"
                      />
                      <p className="text-xs text-slate-400 mt-0.5">Cash, bank and mobile money on the day you started recording activities.</p>
                    </div>

                    <div>
                      <label className="accounting-label">Monthly Operating Turnover (FRW)</label>
                      <input
                        type="number"
                        value={smeForm.monthlyTurnover || ''}
                        onChange={(e) => setSmeForm({ ...smeForm, monthlyTurnover: Number(e.target.value) || 0 })}
                        placeholder="e.g. 8500000"
                        className="accounting-input w-full font-mono font-bold text-slate-900"
                      />
                      <p className="text-xs text-slate-400 mt-0.5">Annualized Revenue: {formatRWF(Number(smeForm.monthlyTurnover || 0) * 12)}</p>
                    </div>

                    <div>
                      <label className="accounting-label">Gross Margin Percentage (%)</label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.1"
                        value={smeForm.grossMarginPercentage || ''}
                        onChange={(e) => setSmeForm({ ...smeForm, grossMarginPercentage: Number(e.target.value) || 0 })}
                        placeholder="e.g. 28.5"
                        className="accounting-input w-full font-mono font-bold text-slate-900"
                      />
                      <p className="text-xs text-slate-400 mt-0.5">Estimated gross markup percentage after direct COGS</p>
                    </div>
                  </div>

                  {/* Bottom Actions Bar */}
                  <div className="ebm-totalbar flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-500 uppercase font-semibold">Owner&apos;s equity:</span>
                      <span className={`text-lg font-bold font-mono ${ownerCapital < 0 ? 'text-danger' : 'text-emerald-700'}`}>{formatRWF(ownerCapital)}</span>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-auto">
                      <button type="submit" disabled={saving} className="cell-btn cell-btn-success disabled:opacity-60">
                        <Check />
                        <span>{saving ? 'Saving...' : 'Save opening cash & snapshot'}</span>
                      </button>
                      <button type="button" onClick={handleCancelEdit} className="cell-btn cell-btn-dark">
                        <X />
                        <span>Reset</span>
                      </button>
                    </div>
                  </div>
                </form>
              )}

              {/* ===================================================================== */}
              {/* TAB 4: WORKFORCE & PAYROLL FORM */}
              {/* ===================================================================== */}
              {activeTab === 'workforce' && (
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div className="ebm-form" data-title="Workforce">
                    <div>
                      <label className="accounting-label">
                        Full-Time Permanent Staff <span className="text-rose-600">*</span>
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={smeForm.fullTimeEmployees || ''}
                        onChange={(e) => setSmeForm({ ...smeForm, fullTimeEmployees: Number(e.target.value) || 0 })}
                        placeholder="e.g. 8"
                        required
                        className="accounting-input w-full font-mono font-bold"
                      />
                      <p className="text-xs text-slate-400 mt-0.5">Contracted full-time operational employees</p>
                    </div>

                    <div>
                      <label className="accounting-label">
                        Part-Time & Casual Workers <span className="text-rose-600">*</span>
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={smeForm.partTimeEmployees || ''}
                        onChange={(e) => setSmeForm({ ...smeForm, partTimeEmployees: Number(e.target.value) || 0 })}
                        placeholder="e.g. 4"
                        required
                        className="accounting-input w-full font-mono font-bold"
                      />
                      <p className="text-xs text-slate-400 mt-0.5">Seasonal, casual, or hourly labor staff</p>
                    </div>

                    <div>
                      <label className="accounting-label">
                        Total Monthly Payroll (FRW) <span className="text-rose-600">*</span>
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={smeForm.monthlyPayroll || ''}
                        onChange={(e) => setSmeForm({ ...smeForm, monthlyPayroll: Number(e.target.value) || 0 })}
                        placeholder="e.g. 2400000"
                        required
                        className="accounting-input w-full font-mono font-bold text-amber-700"
                      />
                      <p className="text-xs text-slate-400 mt-0.5">
                        Avg. Cost: {totalEmployees > 0 ? formatRWF(Math.round(Number(smeForm.monthlyPayroll || 0) / totalEmployees)) : '—'} / person
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="accounting-label">Key Operational Roles & Responsibilities</label>
                    <textarea
                      rows={3}
                      value={smeForm.keyRoles}
                      onChange={(e) => setSmeForm({ ...smeForm, keyRoles: e.target.value })}
                      placeholder="e.g. Managing Director, Head Baker, Quality Control Officer, Logistics Coordinator, Sales Reps..."
                      className="accounting-textarea w-full"
                    />
                  </div>

                  {/* Bottom Actions Bar */}
                  <div className="ebm-totalbar flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-500 uppercase font-semibold">Total Monthly Payroll:</span>
                      <span className="text-lg font-bold font-mono text-amber-700">{formatRWF(Number(smeForm.monthlyPayroll || 0))}</span>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-auto">
                      <button
                        type="submit"
                        disabled={saving}
                        className="accounting-btn-primary"
                      >
                        <Check className="w-4 h-4" />
                        <span>{saving ? 'Saving...' : 'Save Workforce Ledger'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleCancelEdit}
                        className="accounting-btn-secondary"
                      >
                        <X className="w-4 h-4" />
                        <span>Reset</span>
                      </button>
                    </div>
                  </div>
                </form>
              )}

              {/* ===================================================================== */}
              {/* TAB 5: STRATEGY & AI CATEGORIZATION FORM */}
              {/* ===================================================================== */}
              {activeTab === 'strategy' && (
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div className="ebm-form" data-title="Strategy">
                    <div>
                      <label className="accounting-label">
                        Business Lifecycle Stage <span className="text-rose-600">*</span>
                      </label>
                      <select
                        value={smeForm.businessStage}
                        onChange={(e) => setSmeForm({ ...smeForm, businessStage: e.target.value })}
                        className="accounting-select w-full"
                      >
                        <option value="Seed / Startup (0-1 yr)">Seed / Startup (0-1 yr)</option>
                        <option value="Early Growth (1-3 yrs)">Early Growth (1-3 yrs)</option>
                        <option value="Growth / Scaling (3+ yrs)">Growth / Scaling (3+ yrs)</option>
                        <option value="Established / Mature">Established / Mature</option>
                      </select>
                    </div>

                    <div>
                      <label className="accounting-label">
                        Digitization & Technology Maturity <span className="text-rose-600">*</span>
                      </label>
                      <select
                        value={smeForm.digitizationLevel}
                        onChange={(e) => setSmeForm({ ...smeForm, digitizationLevel: e.target.value })}
                        className="accounting-select w-full"
                      >
                        <option value="Low (Manual Cash Registers)">Low (Manual Paper Registers)</option>
                        <option value="Medium (POS & Mobile Money enabled)">Medium (POS & Mobile Money enabled)</option>
                        <option value="High (Integrated ERP & E-Commerce)">High (Integrated ERP, Cloud & Digital POS)</option>
                      </select>
                    </div>

                    <div className="md:col-span-2">
                      <label className="accounting-label">Target Customer Segments & Market Reach</label>
                      <textarea
                        rows={2}
                        value={smeForm.targetMarket}
                        onChange={(e) => setSmeForm({ ...smeForm, targetMarket: e.target.value })}
                        placeholder="e.g. Urban retail bakeries in Kigali, institutional schools, and regional distributors in Western Province..."
                        className="accounting-textarea w-full"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="accounting-label">Primary Operational Bottlenecks & Challenges</label>
                      <textarea
                        rows={2}
                        value={smeForm.operationalChallenges}
                        onChange={(e) => setSmeForm({ ...smeForm, operationalChallenges: e.target.value })}
                        placeholder="e.g. Working capital constraints for bulk harvest purchasing, cold storage capacity, logistics fuel costs..."
                        className="accounting-textarea w-full"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="accounting-label">Strategic Growth Goals & Capital Deployment Roadmap</label>
                      <textarea
                        rows={2}
                        value={smeForm.strategicGoals}
                        onChange={(e) => setSmeForm({ ...smeForm, strategicGoals: e.target.value })}
                        placeholder="e.g. Expand daily milling throughput by 40%, acquire 2 additional distribution trikes, implement automated packaging..."
                        className="accounting-textarea w-full"
                      />
                    </div>
                  </div>

                  {/* Bottom Actions Bar */}
                  <div className="ebm-totalbar flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-500 uppercase font-semibold">Stage & Maturity:</span>
                      <span className="text-sm font-bold text-brand-strong">{smeForm.businessStage}</span>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-auto">
                      <button
                        type="submit"
                        disabled={saving}
                        className="accounting-btn-primary"
                      >
                        <Check className="w-4 h-4" />
                        <span>{saving ? 'Saving...' : 'Save Strategy & Categorization'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleCancelEdit}
                        className="accounting-btn-secondary"
                      >
                        <X className="w-4 h-4" />
                        <span>Reset</span>
                      </button>
                    </div>
                  </div>
                </form>
              )}
            </div>
          </div>

          {/* ========================================================================= */}
          {/* 5. CONSOLIDATED BUSINESS PROFILE AUDIT LEDGER (Matching BusinessActivities) */}
          {/* ========================================================================= */}
          {showLedgerView && (
            <section className="cell-panel review-cells">
              <div className="cell-title flex-col !items-stretch md:flex-row md:!items-center">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 font-heading flex items-center gap-2">
                    <FileText className="w-4 h-4 text-slate-600" />
                    <span>Consolidated Business Profile Audit & Financial Ledger</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Live balance sheet parameters, asset register, and operational audit trail for {smeForm.businessName || 'your enterprise'}.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <Input
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Search profile audit lines..."
                      className="pl-8 h-8 text-xs w-48 sm:w-60 bg-slate-50 border-slate-200 rounded-lg"
                    />
                  </div>

                  <select
                    value={ledgerFilter}
                    onChange={(e) => setLedgerFilter(e.target.value as any)}
                    className="px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 h-8 outline-none"
                  >
                    <option value="all">All Audit Items ({auditLedgerItems.length})</option>
                    <option value="assets">Assets & Performance</option>
                    <option value="liabilities">Liabilities & Debt</option>
                    <option value="equipments">Equipments ({smeForm.equipments.length})</option>
                    <option value="workforce">Workforce & Payroll</option>
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-slate-500 font-bold border-b border-slate-100 text-xs uppercase tracking-wider">
                      <th className="py-3 px-4">Section</th>
                      <th className="py-3 px-4">Classification</th>
                      <th className="py-3 px-4 min-w-[200px]">Parameter / Metric</th>
                      <th className="py-3 px-4 min-w-[220px]">Specification / Memo</th>
                      <th className="py-3 px-4 text-right">Valuation / Amount (FRW)</th>
                      <th className="py-3 px-4 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {filteredAuditItems.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-slate-400">
                          <Activity className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                          <p className="font-semibold text-xs text-slate-600">No profile metrics matching criteria</p>
                          <p className="text-xs mt-0.5">Use the forms above to update your business profile parameters.</p>
                        </td>
                      </tr>
                    ) : (
                      filteredAuditItems.map((item) => {
                        const getBadge = () => {
                          switch (item.type) {
                            case 'assets':
                              return 'bg-emerald-50 text-emerald-700 border-emerald-200';
                            case 'liabilities':
                              return 'bg-rose-50 text-rose-700 border-rose-200';
                            case 'equipments':
                              return 'bg-brand-soft text-brand-strong border-brand-line';
                            case 'workforce':
                              return 'bg-amber-50 text-amber-700 border-amber-200';
                            default:
                              return 'bg-slate-50 text-slate-700 border-slate-200';
                          }
                        };

                        return (
                          <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                            <td className="py-3 px-4 whitespace-nowrap">
                              <span className={`text-xs font-bold px-2 py-0.5 rounded-full border ${getBadge()}`}>
                                {item.section}
                              </span>
                            </td>
                            <td className="py-3 px-4 font-medium text-slate-600">
                              {item.category}
                            </td>
                            <td className="py-3 px-4">
                              <div className="font-semibold text-slate-900">{item.item}</div>
                              <div className="text-xs text-slate-500 mt-0.5">{item.value}</div>
                            </td>
                            <td className="py-3 px-4 text-slate-500 text-xs">
                              {item.notes}
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-bold whitespace-nowrap">
                              {item.amount > 0 ? (
                                <span className={item.type === 'liabilities' ? 'text-rose-600' : 'text-slate-800'}>
                                  {formatRWF(item.amount)}
                                </span>
                              ) : (
                                <span className="text-slate-400 font-normal">{item.value}</span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-center">
                              <span
                                title="Entered by the business owner. Not yet checked by Elevata or a lender."
                                className={`text-xs font-bold px-2 py-0.5 rounded-md ${item.status === 'Missing' || item.status === 'Not provided'
                                    ? 'bg-amber-50 text-amber-700'
                                    : 'bg-slate-100 text-slate-700'
                                  }`}
                              >
                                {item.status}
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
