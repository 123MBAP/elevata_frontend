import { useState, useMemo, useEffect, useRef } from 'react';
import { matchesOpportunitySectors, businessSectorLabel } from '../lib/categoryTemplate';
import { Link } from 'react-router-dom';
import { useApp, Opportunity } from '../context/AppContext';
import { formatRWF } from '../lib/mockData';
import { apiRequest } from '../lib/api';
import {
  Plus,
  Target,
  Users,
  Layers,
  Calendar,
  Video,
  TrendingUp,
  Search,
  ChevronRight,
  ChevronDown,
  Loader2,
  Info,
  Landmark,
  Tag,
  Bold,
  Italic,
  Underline,
  List,
  ListOrdered,
  Heading2,
  Heading3,
  Quote,
  AlignLeft,
  Eye,
  Edit3,
  Wand2,
  Bookmark,
  GraduationCap,
  Coins,
  Gift,
  Smartphone,
  ShieldCheck,
  Building2,
  FileText,
  Sliders,
  Check,
  CheckCircle,
  X,
  AlertCircle,
  Clock,
  ExternalLink,
  DollarSign,
  FileCheck,
  FileSpreadsheet,
  FileBadge,
  MapPin,
  Mail,
  Phone,
  Globe,
  Share2,
  Send,
  Sparkles,
  CheckCircle2
  ,Trash2,
  Megaphone
} from 'lucide-react';
import SelectOpportunityTypeModal, { OpportunityType as ModalOpportunityType } from '../assets/components/SelectOpportunityTypeModal';
import PublishOpportunityForm from '../assets/components/PublishOpportunityForm';
import ScheduleTrainingModal from '../assets/components/ScheduleTrainingModal';
import FormattedText, { stripFormattedText } from '../assets/components/ui/FormattedText';
import VirtualTrainingDeliveryModal from '../assets/components/VirtualTrainingDeliveryModal';
import VideoPreviewPlayer from '../assets/components/ui/VideoPreviewPlayer';
import GuideDocumentCard from '../assets/components/ui/GuideDocumentCard';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from 'recharts';
import { StatusBadge } from '../assets/components/ui';
import { colors } from '../lib/tokens';

type OpportunityType = 'loan' | 'grant' | 'fintech' | 'insurance' | 'training' | 'guarantee' | 'savings' | 'other';

const getDocIcon = (docName: string, className = "w-4 h-4") => {
  const lower = docName.toLowerCase();
  if (lower.includes('tax') || lower.includes('compliance') || lower.includes('rra')) {
    return <FileCheck className={className} />;
  }
  if (lower.includes('financial') || lower.includes('ledger') || lower.includes('statement') || lower.includes('audit') || lower.includes('cashflow') || lower.includes('bank')) {
    return <FileSpreadsheet className={className} />;
  }
  if (lower.includes('license') || lower.includes('rdb') || lower.includes('registration') || lower.includes('certificate') || lower.includes('id') || lower.includes('profile')) {
    return <FileBadge className={className} />;
  }
  return <FileText className={className} />;
};

export default function OpportunityPublisher() {
  const {
    opportunities,
    applications,
    trainings,
    smes,
    publishOpportunity,
    updateOpportunity,
    deleteOpportunity,
    createTraining
  } = useApp();

  // Dynamic business categories from DB
  const [availableCategories, setAvailableCategories] = useState<{ id: string; businessType: string }[]>([]);
  const [activeDeliveryTraining, setActiveDeliveryTraining] = useState<typeof trainings[0] | null>(null);

  useEffect(() => {
    async function loadCategories() {
      try {
        const res = await apiRequest('/categories');
        if (res?.success && Array.isArray(res.data?.categories)) {
          const formatted = res.data.categories.map((c: any) => ({
            id: c.id,
            businessType: c.businessType || c.cat_name
          })).filter((c: any) => c.businessType);
          setAvailableCategories(formatted);
        }
      } catch (e) {
        console.warn('Unable to load business categories:', e);
      }
    }
    loadCategories();
  }, []);

  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');

  // Page view mode: 'dashboard' | 'create_form'
  const [viewMode, setViewMode] = useState<'dashboard' | 'create_form'>('dashboard');
  const [isTypeModalOpen, setIsTypeModalOpen] = useState(false);
  const [selectedOppType, setSelectedOppType] = useState<ModalOpportunityType>('loan');
  const [selectedOppCategory, setSelectedOppCategory] = useState('Loan');

  // Viewing Opportunity Details Modal State
  const [viewingOpportunity, setViewingOpportunity] = useState<Opportunity | null>(null);
  const [viewModalTab, setViewModalTab] = useState<'overview' | 'terms' | 'eligibility' | 'docs' | 'contact' | 'matches' | 'guide'>('overview');

  // Database-backed portfolio preview
  const portfolioCandidates = useMemo(() => smes.map((sme) => {
    const hasTransactions = sme.sales.length > 0 || sme.monthlyData.length > 0;
    const hasInventory = sme.inventoryItems.length > 0;
    const hasContact = Boolean(sme.email);
    const checks = [
      { label: 'Business profile available', pass: Boolean(sme.name && sme.ownerName) },
      { label: 'Financial activity recorded', pass: hasTransactions },
      { label: 'Inventory records available', pass: hasInventory },
      { label: 'Business contact available', pass: hasContact }
    ];
    const passed = checks.filter((check) => check.pass).length;
    const matchPercent = Math.round((passed / checks.length) * 100);
    const missing = checks.filter((check) => !check.pass).map((check) => check.label);
    return {
      name: sme.name,
      sector: sme.sector,
      matchPercent,
      status: matchPercent >= 75 ? 'Profile Ready' : 'Profile Incomplete',
      checks,
      missing,
      readiness: matchPercent >= 75 ? 'Ready for criteria review' : 'Needs profile data',
      action: missing.length > 0
        ? `Complete: ${missing.join(', ')}.`
        : 'Review this business against the opportunity criteria.'
    };
  }), [smes]);

  // Training Form State (reusing unified ScheduleTrainingModal)
  const [isTrainingModalOpen, setIsTrainingModalOpen] = useState(false);
  const [trainingPrefill, setTrainingPrefill] = useState<Partial<any> | null>(null);

  // Selected Opportunity for detailed view/analytics
  const [selectedOppId, setSelectedOppId] = useState<string>('');
  const [editingOpportunity, setEditingOpportunity] = useState<Opportunity | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editDeadline, setEditDeadline] = useState('');
  const [editMaxFunding, setEditMaxFunding] = useState('');
  const [editStatus, setEditStatus] = useState<'Active' | 'Closed'>('Active');
  const [isSavingOpportunity, setIsSavingOpportunity] = useState(false);
  const [openActionMenuId, setOpenActionMenuId] = useState<string | null>(null);

  // Toast / notification state
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' } | null>(null);

  const triggerToast = (message: string, type: 'success' | 'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const handleOpenEditOpportunity = (opportunity: Opportunity) => {
    setEditingOpportunity(opportunity);
    setSelectedOppType((opportunity.category || 'Loan').toLowerCase() as ModalOpportunityType);
    setSelectedOppCategory(opportunity.category || 'Loan');
    setViewMode('create_form');
  };

  const handleSaveOpportunity = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editingOpportunity || !editTitle.trim() || !editDeadline.trim()) return;

    setIsSavingOpportunity(true);
    try {
      const updated = await updateOpportunity(editingOpportunity.id, {
        title: editTitle.trim(),
        description: editDescription.trim(),
        deadline: editDeadline.trim(),
        maxFunding: editMaxFunding.trim() || 'Flexible',
        status: editStatus
      });
      setViewingOpportunity(updated);
      setEditingOpportunity(null);
      triggerToast(`"${updated.title}" updated successfully.`);
    } catch (error) {
      triggerToast(error instanceof Error ? error.message : 'Unable to update this opportunity.', 'info');
    } finally {
      setIsSavingOpportunity(false);
    }
  };

  const handleDeleteOpportunity = async (opportunity: Opportunity) => {
    if (!window.confirm(`Delete "${opportunity.title}"? This cannot be undone.`)) return;

    try {
      await deleteOpportunity(opportunity.id);
      if (viewingOpportunity?.id === opportunity.id) setViewingOpportunity(null);
      if (selectedOppId === opportunity.id) setSelectedOppId('');
      triggerToast(`"${opportunity.title}" deleted successfully.`);
    } catch (error) {
      triggerToast(error instanceof Error ? error.message : 'Unable to delete this opportunity.', 'info');
    }
  };

  const selectedOpp = useMemo(() => {
    return opportunities.find(o => o.id === selectedOppId) || opportunities[0];
  }, [opportunities, selectedOppId]);

  // Categories helper
  const categories = ['All', 'Loan', 'Grant', 'Savings Product', 'Investment', 'Training', 'Insurance', 'Business Advisory'];

  // Action: Create Training from Gap Analysis
  const handleCreateTrainingFromGap = (missingRequirement: string, count: number) => {
    if (!selectedOpp) return;
    setTrainingPrefill({
      title: `Masterclass: Preparing ${missingRequirement} for Financing`,
      description: `A specialized capacity building workshop scheduled for the ${count} SMEs lacking completed ${missingRequirement.toLowerCase()} files to qualify for the ${selectedOpp.title} program.`,
      date: '2026-08-22',
      time: '09:00 AM - 11:30 AM',
      speaker: 'Dr. Agnes Kalibata (Director, AgroGrow)',
      targetAudience: ['Low Readiness SMEs', ...(selectedOpp.sectors || [])],
      opportunityId: selectedOpp.id,
      opportunityTitle: selectedOpp.title
    });
    setIsTrainingModalOpen(true);
  };

  // Action: Create Training for Specific Opportunity
  const handleCreateTrainingForOpp = (opp: Opportunity) => {
    setTrainingPrefill({
      title: `Capacity Building: Qualifying for ${opp.title}`,
      description: `A specialized training program organized by ${opp.institution} to guide SMEs on eligibility requirements, credit compliance checks, and document compilation to successfully unlock financing under the "${opp.title}" opportunity.`,
      date: '2026-08-25',
      time: '10:00 AM - 12:30 PM',
      speaker: 'Bank Credit Officer & Elevata Consultants',
      speakerOrg: opp.institution,
      targetAudience: ['Low Readiness SMEs', ...(opp.sectors || [])],
      opportunityId: opp.id,
      opportunityTitle: opp.title,
      meetingLink: 'https://meet.elevata.rw/live-capacity'
    });
    setIsTrainingModalOpen(true);
  };

  // KPI Calculations
  const activeOppsCount = opportunities.filter(o => o.status === 'Active').length;
  const totalApplications = applications.length;
  const activeTrainingsCount = trainings.length;

  // Real-time matches computation for selected Opportunity
  const matchedSMEs = useMemo(() => {
    if (!selectedOpp) return [];
    return smes.map(sme => {
      let score = 30; // base score
      let missing: string[] = [];

      // Check Sector match
      const sectorMatch = matchesOpportunitySectors(selectedOpp.sectors, sme);
      if (sectorMatch) score += 20;
      else missing.push('Sector Mismatch');

      // Check Revenue match
      const annualRevenue = sme.monthlyData.reduce((sum, d) => sum + d.revenue, 0) * 2;
      const revenueMatch = annualRevenue >= (selectedOpp.minRevenue || 0);
      if (revenueMatch) score += 20;
      else missing.push('Insufficient Revenue');

      // Check health score match
      const healthMatch = sme.healthScore >= (selectedOpp.minHealthScore || 50);
      if (healthMatch) score += 15;
      else missing.push('Lower Business Health Score');

      // Check readiness score
      const readinessMatch = sme.healthScore + 2 >= (selectedOpp.minReadinessScore || 50);
      if (readinessMatch) score += 15;
      else missing.push('Lower Loan Readiness Score');

      const finalMatchPercent = Math.min(100, score);
      
      let status: 'Highly Qualified' | 'Needs Minor Improvements' | 'Needs Preparation' = 'Needs Preparation';
      if (finalMatchPercent >= 80) status = 'Highly Qualified';
      else if (finalMatchPercent >= 60) status = 'Needs Minor Improvements';

      return {
        ...sme,
        matchPercent: finalMatchPercent,
        status,
        missing,
        revenueTrend: sme.healthTrend === 'up' ? '+8.5%' : '-2.8%'
      };
    }).sort((a, b) => b.matchPercent - a.matchPercent);
  }, [smes, selectedOpp]);

  // Aggregate eligible SMEs from current set
  const totalEligibleSMEs = useMemo(() => {
    return smes.filter(sme => sme.healthScore >= 60).length;
  }, [smes]);

  // Analytics Chart calculations
  const viewsApplicationsChartData = useMemo(() => {
    return [
      { name: '08/01', Views: 45, Applications: 2 },
      { name: '08/02', Views: 82, Applications: 4 },
      { name: '08/03', Views: 120, Applications: 8 },
      { name: '08/04', Views: 195, Applications: 12 },
      { name: '08/05', Views: 240, Applications: 18 }
    ];
  }, []);

  const missingRequirementData = useMemo(() => {
    return [
      { name: 'Financial Statements', count: 312 },
      { name: 'Business Plan', count: 187 },
      { name: 'Tax Clearance', count: 142 },
      { name: 'Minimum Revenue', count: 96 }
    ];
  }, []);

  const filteredOpportunities = useMemo(() => {
    return opportunities.filter(opp => {
      const matchSearch = opp.title.toLowerCase().includes(searchTerm.toLowerCase()) || opp.institution.toLowerCase().includes(searchTerm.toLowerCase());
      const matchCat = activeCategory === 'All' || opp.category === activeCategory;
      return matchSearch && matchCat;
    });
  }, [opportunities, searchTerm, activeCategory]);

  // Active Applications for the viewing opportunity
  const viewingOppApplications = useMemo(() => {
    if (!viewingOpportunity) return [];
    return applications.filter(a => a.opportunityId === viewingOpportunity.id);
  }, [viewingOpportunity, applications]);

  // Matched SMEs specifically for the viewing opportunity modal
  const viewingOppMatchedSmes = useMemo(() => {
    if (!viewingOpportunity) return [];
    return smes.map(sme => {
      let score = 30;
      let missing: string[] = [];

      const sectorMatch = matchesOpportunitySectors(viewingOpportunity.sectors, sme);
      if (sectorMatch) score += 20;
      else missing.push('Sector Mismatch');

      const annualRevenue = sme.monthlyData.reduce((sum, d) => sum + d.revenue, 0) * 2;
      const revenueMatch = annualRevenue >= (viewingOpportunity.minRevenue || 0);
      if (revenueMatch) score += 20;
      else missing.push('Insufficient Revenue');

      const healthMatch = sme.healthScore >= (viewingOpportunity.minHealthScore || 50);
      if (healthMatch) score += 15;
      else missing.push('Lower Business Health');

      const readinessMatch = sme.healthScore + 2 >= (viewingOpportunity.minReadinessScore || 50);
      if (readinessMatch) score += 15;
      else missing.push('Lower Readiness');

      const finalMatchPercent = Math.min(100, score);
      let status: 'Highly Qualified' | 'Needs Minor Improvements' | 'Needs Preparation' = 'Needs Preparation';
      if (finalMatchPercent >= 80) status = 'Highly Qualified';
      else if (finalMatchPercent >= 60) status = 'Needs Minor Improvements';

      return {
        ...sme,
        matchPercent: finalMatchPercent,
        status,
        missing
      };
    }).sort((a, b) => b.matchPercent - a.matchPercent);
  }, [viewingOpportunity, smes]);

  // Full page view rendering for Opportunity Creation Form
  if (viewMode === 'create_form') {
    return (
      <div className="min-h-screen bg-surface">
        {toast && (
          <div className="fixed top-5 right-5 z-50 flex items-center gap-3 bg-header text-white px-5 py-3.5 rounded-lg shadow-modal text-xs font-semibold animate-in fade-in slide-in-from-top-4 duration-200 border border-slate-500">
            <span>{toast.message}</span>
          </div>
        )}

        <PublishOpportunityForm
          oppType={selectedOppType}
          oppCategory={selectedOppCategory}
          initialOpportunity={editingOpportunity}
          onCancel={() => {
            setEditingOpportunity(null);
            setViewMode('dashboard');
          }}
          onPublish={async (data) => {
            try {
              const saved = editingOpportunity
                ? await updateOpportunity(editingOpportunity.id, data)
                : await publishOpportunity(data);
              triggerToast(`"${data.title}" ${editingOpportunity ? 'updated' : 'published'} successfully.`);
              setEditingOpportunity(null);
              setViewMode('dashboard');
              if (saved && saved.id) {
                setSelectedOppId(saved.id);
                setViewingOpportunity(saved);
                setViewModalTab('overview');
              }
            } catch (error) {
              triggerToast(error instanceof Error ? error.message : 'Unable to publish this opportunity.', 'info');
            }
          }}
          onChangeType={() => setIsTypeModalOpen(true)}
          availableCategories={availableCategories}
          simulatedCandidates={portfolioCandidates}
          formatRWF={formatRWF}
        />

        {/* SELECT TYPE POPUP MODAL (ACCESSIBLE VIA CHANGE TYPE) */}
        <SelectOpportunityTypeModal
          isOpen={isTypeModalOpen}
          onClose={() => setIsTypeModalOpen(false)}
          onSelectType={(type, category) => {
            setSelectedOppType(type);
            setSelectedOppCategory(category);
            setIsTypeModalOpen(false);
          }}
        />
      </div>
    );
  }

  return (
    <div className="opp-page space-y-5 pb-16">
      {/* Toast */}
      {toast && (
        <div className="fixed right-5 top-5 z-[90] flex items-center gap-2.5 border border-success-line bg-white px-4 py-3 text-sm font-medium text-ink shadow-modal">
          <CheckCircle className="h-4 w-4 text-success" />
          <span>{toast.message}</span>
        </div>
      )}

      {/* ===== Title bar (EBM style) ===== */}
      <div className="cell-panel flex flex-col items-stretch !border-brand-strong sm:flex-row">
        <div className="flex flex-1 items-center gap-3 bg-brand-strong px-5 py-4 text-white">
          <Megaphone className="h-6 w-6 shrink-0" />
          <div className="min-w-0">
            <h1 className="text-xl font-bold !text-white">Opportunity Publisher</h1>
            <p className="text-sm text-white/80">Publish financial products, review AI-matched SMEs and run trainings.</p>
          </div>
        </div>
        <div className="flex items-stretch bg-brand-strong">
          <button
            type="button"
            onClick={() => {
              setTrainingPrefill(null);
              setIsTrainingModalOpen(true);
            }}
            className="cell-btn cell-btn-warning flex-1 border-l border-white/40"
          >
            <Video /> Schedule training
          </button>
          <button type="button" onClick={() => setIsTypeModalOpen(true)} className="cell-btn cell-btn-success flex-1 border-l border-white/40">
            <Plus /> Publish opportunity
          </button>
        </div>
      </div>

      {/* ===== Overview (header cell over big number) ===== */}
      <section className="cell-panel">
        <div className="cell-title">
          <h2>Overview</h2>
          <small>{new Date().toLocaleString()}</small>
        </div>
        <div className="cell-stats">
          {[
            { label: 'Active opportunities', value: activeOppsCount, hint: 'Live on the platform', icon: Layers },
            { label: 'Eligible SMEs', value: totalEligibleSMEs, hint: 'Qualify for a program', icon: Target },
            { label: 'Applications', value: totalApplications, hint: 'Across all programs', icon: Users },
            { label: 'Upcoming trainings', value: activeTrainingsCount, hint: 'Virtual sessions booked', icon: Calendar },
          ].map((s) => (
            <div key={s.label}>
              <div className="stat-head">
                <s.icon className="h-4 w-4" /> {s.label}
              </div>
              <div className="stat-value">{s.value}</div>
              <div className="stat-hint">{s.hint}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ===== Opportunities table + match engine ===== */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <section className="cell-panel xl:col-span-2">
          <div className="cell-title">
            <h2>Published opportunities ({filteredOpportunities.length})</h2>
            <small>Click a row to select it</small>
          </div>

          <div className="cell-toolbar">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                placeholder="Search by title, institution or category…"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3"
              />
            </div>
            <select value={activeCategory} onChange={(e) => setActiveCategory(e.target.value)} className="w-48 px-3">
              {categories.map((c) => (
                <option key={c} value={c}>{c === 'All' ? 'All categories' : c}</option>
              ))}
            </select>
            <button type="button" onClick={() => setIsTypeModalOpen(true)} className="cell-btn cell-btn-primary">
              <Plus /> New
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="cell-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Max funding</th>
                  <th className="text-right">Apps</th>
                  <th>Closes</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredOpportunities.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-500">
                      No opportunities yet.{' '}
                      <button type="button" onClick={() => setIsTypeModalOpen(true)} className="font-semibold text-brand hover:underline">
                        Publish the first one
                      </button>
                    </td>
                  </tr>
                )}
                {filteredOpportunities.map((opp) => {
                  const hasVideo = Boolean(opp.videoUrl || (opp.metadata as any)?.videoUrl);
                  const hasGuide = Boolean(opp.guideDocument || (opp.metadata as any)?.guideDocument);
                  return (
                    <tr
                      key={opp.id}
                      onClick={() => setSelectedOppId(opp.id)}
                      className={`cursor-pointer ${selectedOppId === opp.id ? 'is-selected' : ''}`}
                    >
                      <td>
                        <div className="font-semibold text-ink">{opp.title}</div>
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span>{opp.institution}</span>
                          {hasVideo && <span className="flex items-center gap-0.5 text-brand"><Video className="h-3 w-3" /> Video</span>}
                          {hasGuide && <span className="flex items-center gap-0.5 text-success"><FileText className="h-3 w-3" /> Guide</span>}
                        </div>
                      </td>
                      <td className="whitespace-nowrap">{opp.category}</td>
                      <td className="whitespace-nowrap font-mono">{opp.maxFunding}</td>
                      <td className="text-right font-mono font-semibold">{opp.applicationsCount}</td>
                      <td className="whitespace-nowrap font-mono">{opp.deadline}</td>
                      <td><StatusBadge status={opp.status} size="sm" /></td>
                      <td className="text-right">
                        <div className="relative inline-block" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => setOpenActionMenuId(openActionMenuId === opp.id ? null : opp.id)}
                            className="cell-btn cell-btn-primary cell-btn-sm"
                            aria-expanded={openActionMenuId === opp.id}
                            aria-haspopup="menu"
                          >
                            Actions <ChevronDown className={`transition-transform ${openActionMenuId === opp.id ? 'rotate-180' : ''}`} />
                          </button>
                          {openActionMenuId === opp.id && (
                            <div role="menu" className="absolute right-0 top-9 z-30 w-48 border border-slate-400 bg-white text-left shadow-modal">
                              {[
                                { label: 'View details', icon: Eye, tone: 'text-ink', run: () => { setSelectedOppId(opp.id); setViewingOpportunity(opp); setViewModalTab('overview'); } },
                                { label: 'Edit', icon: Edit3, tone: 'text-ink', run: () => handleOpenEditOpportunity(opp) },
                                { label: 'Schedule training', icon: GraduationCap, tone: 'text-ink', run: () => { setSelectedOppId(opp.id); handleCreateTrainingForOpp(opp); } },
                                { label: 'View matches', icon: Target, tone: 'text-ink', run: () => { setSelectedOppId(opp.id); setTimeout(() => document.getElementById('eligible-table')?.scrollIntoView({ behavior: 'smooth' }), 50); } },
                                { label: 'Delete', icon: Trash2, tone: 'text-danger', run: () => { void handleDeleteOpportunity(opp); } },
                              ].map((item) => (
                                <button
                                  key={item.label}
                                  type="button"
                                  role="menuitem"
                                  onClick={() => {
                                    setOpenActionMenuId(null);
                                    item.run();
                                  }}
                                  className={`flex w-full items-center gap-2.5 border-b border-line px-3 py-2.5 text-sm font-medium last:border-b-0 hover:bg-brand-soft ${item.tone}`}
                                >
                                  <item.icon className="h-4 w-4 opacity-70" /> {item.label}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Match engine */}
        <section className="cell-panel flex flex-col">
          <div className="cell-title">
            <h2>Match engine</h2>
            {selectedOpp && (
              <button
                type="button"
                onClick={() => {
                  setViewingOpportunity(selectedOpp);
                  setViewModalTab('overview');
                }}
                className="flex items-center gap-1 text-sm font-semibold text-white/90 hover:text-white"
              >
                <Eye className="h-4 w-4" /> Inspect
              </button>
            )}
          </div>
          <dl className="cell-kv border-b border-slate-400">
            <div><dt>Program</dt><dd>{selectedOpp?.title || 'None selected'}</dd></div>
            <div><dt>Sectors</dt><dd>{(selectedOpp?.sectors || []).join(', ') || 'All sectors'}</dd></div>
            <div><dt>Min revenue</dt><dd className="font-mono">{formatRWF(selectedOpp?.minRevenue || 0)}</dd></div>
            <div><dt>Readiness threshold</dt><dd className="font-mono">{selectedOpp?.minReadinessScore || 60}%</dd></div>
          </dl>

          <table className="cell-table">
            <thead>
              <tr>
                <th>Match group</th>
                <th className="text-right">SMEs</th>
              </tr>
            </thead>
            <tbody>
              {[
                { label: 'Highly qualified', key: 'Highly Qualified', dot: 'bg-success' },
                { label: 'Minor improvements', key: 'Needs Minor Improvements', dot: 'bg-warning' },
                { label: 'Needs preparation', key: 'Needs Preparation', dot: 'bg-danger' },
              ].map((g) => {
                const list = matchedSMEs.filter((s) => s.status === g.key);
                return (
                  <tr key={g.key}>
                    <td>
                      <div className="flex items-center gap-2 font-semibold">
                        <span className={`size-2.5 shrink-0 rounded-full ${g.dot}`} /> {g.label}
                      </div>
                      <div className="truncate text-xs text-slate-500">{list.map((s) => s.name).join(', ') || 'None in scope'}</div>
                    </td>
                    <td className="text-right font-mono text-lg font-semibold">{list.length}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <div className="mt-auto grid grid-cols-2 border-t border-slate-400">
            <button
              type="button"
              disabled={!selectedOpp}
              onClick={() => {
                if (selectedOpp) {
                  setViewingOpportunity(selectedOpp);
                  setViewModalTab('overview');
                }
              }}
              className="cell-btn cell-btn-dark !shadow-none border-r border-slate-300 disabled:opacity-50"
            >
              <Eye /> Specs
            </button>
            <button
              type="button"
              onClick={() => document.getElementById('eligible-table')?.scrollIntoView({ behavior: 'smooth' })}
              className="cell-btn cell-btn-primary"
            >
              <Target /> Matched SMEs
            </button>
          </div>
        </section>
      </div>

      {/* ===== Matched SMEs ===== */}
      <section id="eligible-table" className="cell-panel">
        <div className="cell-title">
          <h2>AI-matched eligible SMEs {selectedOpp ? `— ${selectedOpp.title}` : ''}</h2>
          <button
            type="button"
            onClick={() => triggerToast('Invited all highly qualified SMEs to apply via automated messaging.')}
            className="cell-btn cell-btn-success cell-btn-sm"
          >
            <Send /> Invite all
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="cell-table">
            <thead>
              <tr>
                <th>Business</th>
                <th>Sector</th>
                <th className="text-right">Readiness</th>
                <th>Health</th>
                <th>Revenue</th>
                <th>AI fit</th>
                <th>Gaps</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {matchedSMEs.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-500">No matched SMEs for this selection yet.</td>
                </tr>
              )}
              {matchedSMEs.map((sme) => (
                <tr key={sme.id}>
                  <td>
                    <div className="font-semibold">{sme.name}</div>
                    <div className="text-xs text-slate-500">{sme.ownerName} · {sme.email}</div>
                  </td>
                  <td>{businessSectorLabel(sme)}</td>
                  <td className="text-right font-mono font-semibold">{sme.healthScore + 2}%</td>
                  <td>
                    <div className="flex items-center gap-2">
                      <span className="w-8 font-mono font-semibold">{sme.healthScore}</span>
                      <div className="h-2 w-16 shrink-0 bg-slate-200">
                        <div
                          className={`h-full ${sme.healthScore >= 80 ? 'bg-success' : sme.healthScore >= 60 ? 'bg-warning' : 'bg-danger'}`}
                          style={{ width: `${sme.healthScore}%` }}
                        />
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className={`inline-flex items-center gap-1 font-semibold ${sme.healthTrend === 'up' ? 'text-success' : 'text-slate-500'}`}>
                      <TrendingUp className="h-3.5 w-3.5" /> {sme.revenueTrend}
                    </span>
                  </td>
                  <td>
                    <StatusBadge
                      label={sme.status}
                      tone={sme.status === 'Highly Qualified' ? 'success' : sme.status === 'Needs Minor Improvements' ? 'warning' : 'danger'}
                      size="sm"
                      icon={null}
                    />
                  </td>
                  <td>
                    {sme.missing.length === 0 ? (
                      <span className="font-medium text-success">Meets all criteria</span>
                    ) : (
                      <span className="block max-w-[220px] truncate" title={sme.missing.join(', ')}>{sme.missing.join(', ')}</span>
                    )}
                  </td>
                  <td className="text-right">
                    <button
                      type="button"
                      onClick={() => triggerToast(`Invited ${sme.name} to apply for "${selectedOpp?.title}".`)}
                      className="cell-btn cell-btn-success cell-btn-sm"
                    >
                      Invite
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* ===== Analytics ===== */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <section className="cell-panel">
          <div className="cell-title"><h2>Engagement trend</h2><small>Views vs applications</small></div>
          <div className="h-60 p-3">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={viewsApplicationsChartData} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={colors.line} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: colors.axis }} />
                <YAxis tick={{ fontSize: 11, fill: colors.axis }} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 0, borderColor: colors.line }} />
                <Area type="monotone" dataKey="Views" stroke={colors.brand} fill={colors.brandSoft} />
                <Area type="monotone" dataKey="Applications" stroke={colors.success} fill={colors.successSoft} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="cell-panel">
          <div className="cell-title"><h2>Conversion funnel</h2><small>View → approval</small></div>
          <table className="cell-table">
            <thead>
              <tr><th>Stage</th><th className="text-right">Count</th><th className="text-right">Rate</th></tr>
            </thead>
            <tbody>
              {[
                { label: 'Views', value: selectedOpp?.views || 100, pct: '100%', width: '100%', bar: 'bg-brand' },
                { label: 'Interested', value: selectedOpp?.saved || 30, pct: `${Math.round(((selectedOpp?.saved || 30) / (selectedOpp?.views || 100)) * 100)}%`, width: '40%', bar: 'bg-brand/70' },
                { label: 'Applications', value: selectedOpp?.applicationsCount || 5, pct: `${Math.round(((selectedOpp?.applicationsCount || 5) / (selectedOpp?.views || 100)) * 100)}%`, width: '15%', bar: 'bg-warning' },
                { label: 'Approved', value: 1, pct: '20% of apps', width: '5%', bar: 'bg-success' },
              ].map((step) => (
                <tr key={step.label}>
                  <td>
                    <div className="font-semibold">{step.label}</div>
                    <div className="mt-1 h-1.5 w-full bg-slate-200">
                      <div className={`h-full ${step.bar}`} style={{ width: step.width }} />
                    </div>
                  </td>
                  <td className="text-right font-mono font-semibold">{step.value}</td>
                  <td className="whitespace-nowrap text-right text-slate-600">{step.pct}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="cell-panel">
          <div className="cell-title"><h2>Why SMEs don't qualify</h2></div>
          <table className="cell-table">
            <thead>
              <tr><th>Missing requirement</th><th className="text-right">SMEs</th><th /></tr>
            </thead>
            <tbody>
              {missingRequirementData.map((item) => (
                <tr key={item.name}>
                  <td className="font-semibold">{item.name}</td>
                  <td className="text-right font-mono font-semibold">{item.count}</td>
                  <td className="text-right">
                    <button
                      type="button"
                      onClick={() => handleCreateTrainingFromGap(item.name, item.count)}
                      className="cell-btn cell-btn-warning cell-btn-sm"
                      title="Create a training for this gap"
                    >
                      <GraduationCap /> Train
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>

      {/* ===== Trainings ===== */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <section className="cell-panel lg:col-span-2">
          <div className="cell-title">
            <h2>Virtual training manager</h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setTrainingPrefill(null);
                  setIsTrainingModalOpen(true);
                }}
                className="cell-btn cell-btn-success cell-btn-sm"
              >
                <Plus /> New session
              </button>
              <Link to="/banker/trainings" className="cell-btn cell-btn-primary cell-btn-sm">
                <GraduationCap /> Studio
              </Link>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="cell-table">
              <thead>
                <tr>
                  <th>Session</th>
                  <th>When</th>
                  <th>Speaker</th>
                  <th className="text-right">Enrolled</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {trainings.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-500">No training sessions scheduled yet.</td>
                  </tr>
                )}
                {trainings.map((tr) => {
                  const isLive = tr.status === 'live';
                  const isCompleted = tr.status === 'completed';
                  const waitingCount = tr.attendees?.filter((a) => a.status === 'waiting').length || 0;
                  const attended = tr.attendees?.filter((a) => a.status === 'admitted').length || 0;
                  return (
                    <tr key={tr.id}>
                      <td>
                        <div className="font-semibold">{tr.title}</div>
                        <div className="line-clamp-1 text-xs text-slate-500">{stripFormattedText(tr.description, 'Capacity building training session.')}</div>
                      </td>
                      <td className="whitespace-nowrap font-mono text-sm">{tr.date}<div className="text-xs text-slate-500">{tr.time}</div></td>
                      <td>{tr.speaker}</td>
                      <td className="text-right font-mono">{tr.participantsCount}<div className="text-xs text-slate-500">{attended} attended</div></td>
                      <td>
                        <div className="flex flex-wrap gap-1">
                          {isLive ? (
                            <StatusBadge label="Live now" tone="danger" size="sm" icon={null} className="animate-pulse" />
                          ) : isCompleted ? (
                            <StatusBadge status="completed" size="sm" />
                          ) : (
                            <StatusBadge label="Scheduled" tone="brand" size="sm" icon={Clock} />
                          )}
                          {waitingCount > 0 && <StatusBadge label={`${waitingCount} waiting`} tone="warning" size="sm" icon={null} />}
                        </div>
                      </td>
                      <td className="text-right">
                        <div className="inline-flex">
                          <button
                            type="button"
                            onClick={() => triggerToast(`Invited target SME audience for: ${tr.title}`)}
                            className="cell-btn cell-btn-success cell-btn-sm"
                          >
                            Invite
                          </button>
                          <button
                            type="button"
                            onClick={() => setActiveDeliveryTraining(tr)}
                            className={`cell-btn cell-btn-sm text-white ${isLive ? 'bg-danger hover:bg-danger-hover' : 'cell-btn-primary'}`}
                          >
                            <Video /> {isLive ? 'Enter' : 'Deliver'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="cell-panel flex flex-col">
          <div className="cell-title"><h2>AI capacity impact</h2></div>
          <p className="border-b border-slate-300 p-4 text-sm leading-relaxed text-body">
            Virtual trainings raise average SME readiness by <strong className="font-semibold text-success">+12%</strong>. Target under-qualified SMEs next.
          </p>
          <table className="cell-table">
            <thead>
              <tr><th>Recommended participant</th><th className="text-right">Readiness</th></tr>
            </thead>
            <tbody>
              {[
                { name: 'Jean Bosco (Maize Agro)', score: 64, tone: 'text-warning' },
                { name: 'David Mugisha (Logistics)', score: 45, tone: 'text-danger' },
              ].map((p) => (
                <tr key={p.name}>
                  <td>{p.name}</td>
                  <td className={`text-right font-mono font-semibold ${p.tone}`}>{p.score}%</td>
                </tr>
              ))}
            </tbody>
          </table>
          <button
            type="button"
            onClick={() => triggerToast('Invited recommended participants to the next workshop.')}
            className="cell-btn cell-btn-primary mt-auto w-full border-t border-slate-400"
          >
            <Send /> Invite participants
          </button>
        </section>
      </div>

      {/* ========================================================================= */}
      {/* EDIT PUBLISHED OPPORTUNITY MODAL */}
      {editingOpportunity && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSaveOpportunity}
            className="square-cells flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden border border-brand-strong bg-white shadow-modal"
          >
            <div className="cell-title shrink-0">
              <div className="flex min-w-0 items-center gap-2.5">
                <Edit3 className="h-5 w-5 shrink-0" />
                <div className="min-w-0">
                  <h2 className="truncate">Edit opportunity</h2>
                  <p className="truncate">{editingOpportunity.title}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingOpportunity(null)}
                className="cell-btn cell-btn-light cell-btn-sm"
                aria-label="Close edit opportunity dialog"
              >
                <X />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto bg-surface p-4">
              <div className="ebm-form" data-title="Program">
                <div>
                  <label className="accounting-label">
                    Title <span className="text-danger">*</span>
                  </label>
                  <input value={editTitle} onChange={(event) => setEditTitle(event.target.value)} required />
                </div>
                <div>
                  <label className="accounting-label">
                    Description <span className="text-danger">*</span>
                  </label>
                  <textarea value={editDescription} onChange={(event) => setEditDescription(event.target.value)} rows={4} required />
                </div>
              </div>

              <div className="ebm-form" data-title="Publication">
                <div>
                  <label className="accounting-label">
                    Maximum funding <span className="text-danger">*</span>
                  </label>
                  <input
                    value={editMaxFunding}
                    onChange={(event) => setEditMaxFunding(event.target.value)}
                    placeholder="e.g. 25,000,000 FRW"
                    className="font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="accounting-label">
                    Closing date <span className="text-danger">*</span>
                  </label>
                  <input type="date" value={editDeadline} onChange={(event) => setEditDeadline(event.target.value)} required />
                </div>
                <div>
                  <label className="accounting-label">Status</label>
                  <select value={editStatus} onChange={(event) => setEditStatus(event.target.value as 'Active' | 'Closed')}>
                    <option value="Active">Active — visible to SMEs</option>
                    <option value="Closed">Closed — no new applications</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex shrink-0 justify-end border-t border-slate-400 bg-white">
              <button type="button" onClick={() => setEditingOpportunity(null)} className="cell-btn cell-btn-white border-l border-slate-300">
                Cancel
              </button>
              <button type="submit" disabled={isSavingOpportunity} className="cell-btn cell-btn-success disabled:opacity-60">
                {isSavingOpportunity ? <Loader2 className="animate-spin" /> : <Check />} Save changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* DETAILED PUBLISHED OPPORTUNITY VIEW MODAL (INSPECT PUBLISHED OPPORTUNITIES) */}
      {/* ========================================================================= */}
      {viewingOpportunity && (() => {
        const meta = (viewingOpportunity.metadata as any) || {};
        const bannerImage = meta.bannerImage || meta.imageUrl;
        const videoUrl = viewingOpportunity.videoUrl || meta.videoUrl;
        const guideDoc = viewingOpportunity.guideDocument || meta.guideDocument;
        const hasGuide = Boolean(videoUrl || guideDoc);

        const appMethodRaw = meta.applicationMethod;
        const appMethod = typeof appMethodRaw === 'object' && appMethodRaw !== null
          ? (appMethodRaw.type || 'elevata')
          : (typeof appMethodRaw === 'string' && appMethodRaw ? appMethodRaw : 'elevata');
        const appInstructions = (typeof appMethodRaw === 'object' && appMethodRaw?.instructions) || meta.applicationInstructions;
        const appExternalUrl = (typeof appMethodRaw === 'object' && appMethodRaw?.externalUrl) || meta.externalApplicationUrl;

        const publisher = viewingOpportunity.publisher;
        const highlyQualifiedCount = viewingOppMatchedSmes.filter((s) => s.status === 'Highly Qualified').length;

        const tabs = [
          { id: 'overview', label: 'Overview', icon: Info },
          { id: 'terms', label: 'Financial terms', icon: Coins },
          { id: 'eligibility', label: 'Criteria', icon: ShieldCheck },
          { id: 'docs', label: `Documents (${(viewingOpportunity.requiredDocs || []).length})`, icon: FileText },
          { id: 'contact', label: hasGuide ? 'How to apply · guide' : 'How to apply', icon: Building2 },
          { id: 'matches', label: `Matches & apps (${highlyQualifiedCount})`, icon: Users },
        ] as const;

        return (
          <div className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-slate-900/60 p-3 backdrop-blur-xs animate-in fade-in duration-150 sm:p-6">
            <div
              role="dialog"
              aria-modal="true"
              aria-label={viewingOpportunity.title}
              className="square-cells my-4 w-full max-w-4xl border border-brand-strong bg-white shadow-modal animate-in zoom-in-95 duration-150 sm:my-8"
            >
              {/* Title bar */}
              <div className="cell-title !items-start !py-3">
                <div className="min-w-0">
                  <h2 className="!text-lg !font-bold">{viewingOpportunity.title}</h2>
                  <p className="flex flex-wrap items-center gap-x-2">
                    <span className="inline-flex items-center gap-1"><Building2 className="h-3.5 w-3.5" /> {viewingOpportunity.institution}</span>
                    {publisher?.representativeName && <span>· Lead: {publisher.representativeName}</span>}
                    {publisher?.operatingScope && <span>· Scope: {publisher.operatingScope}</span>}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setViewingOpportunity(null)}
                  className="cell-btn cell-btn-light cell-btn-sm shrink-0"
                  aria-label="Close modal"
                >
                  <X />
                </button>
              </div>

              {/* Category / status strip */}
              <div className="flex flex-wrap items-center gap-2 border-b border-slate-400 bg-[#eaf5fb] px-4 py-2">
                <span className="cell-chip"><Tag /> {viewingOpportunity.category}</span>
                <StatusBadge status={viewingOpportunity.status || 'Active'} size="sm" />
                {viewingOpportunity.createdAt && (
                  <span className="ml-auto font-mono text-xs text-slate-600">
                    Published {viewingOpportunity.createdAt.split('T')[0]}
                  </span>
                )}
              </div>

              {/* Key figures */}
              <div className="cell-stats cell-stats-compact border-b border-slate-400">
                {[
                  { label: 'Max financing', value: viewingOpportunity.maxFunding || 'Not specified', icon: DollarSign },
                  { label: 'Closing date', value: viewingOpportunity.deadline || 'Open enrollment', icon: Calendar },
                  { label: 'Applications', value: `${viewingOpportunity.applicationsCount || viewingOppApplications.length || 0} submitted`, icon: Users },
                  { label: 'Min readiness', value: `${viewingOpportunity.minReadinessScore || 60}%`, icon: Target },
                ].map((s) => (
                  <div key={s.label}>
                    <div className="stat-head"><s.icon className="h-4 w-4" /> {s.label}</div>
                    <div className="stat-value">{s.value}</div>
                  </div>
                ))}
              </div>

              {/* Tabs */}
              <div className="cell-tabs" role="tablist">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={viewModalTab === tab.id}
                    onClick={() => setViewModalTab(tab.id)}
                  >
                    <tab.icon /> {tab.label}
                  </button>
                ))}
              </div>

              {/* Body */}
              <div className="space-y-4 bg-surface p-4 text-sm text-ink">

                {/* TAB 1: OVERVIEW */}
                {viewModalTab === 'overview' && (
                  <>
                    {bannerImage && (
                      <div className="cell-panel h-44 overflow-hidden bg-slate-900 sm:h-56">
                        <img src={bannerImage} alt={viewingOpportunity.title} className="h-full w-full object-cover" />
                      </div>
                    )}

                    <section className="cell-panel">
                      <div className="cell-subtitle"><span className="flex items-center gap-1.5"><FileText /> Description</span></div>
                      <div className="cell-body">
                        {viewingOpportunity.description ? (
                          <FormattedText text={viewingOpportunity.description} />
                        ) : (
                          <p className="italic text-slate-500">No detailed description provided.</p>
                        )}
                      </div>
                    </section>

                    {viewingOpportunity.benefits && (
                      <section className="cell-panel">
                        <div className="cell-subtitle"><span className="flex items-center gap-1.5"><Sparkles /> Benefits &amp; incentives</span></div>
                        <div className="cell-body">
                          <FormattedText text={viewingOpportunity.benefits} />
                        </div>
                      </section>
                    )}

                    <section className="cell-panel">
                      <div className="cell-subtitle">Targeted sectors</div>
                      <div className="cell-body flex flex-wrap gap-2">
                        {(viewingOpportunity.sectors || []).length > 0 ? (
                          viewingOpportunity.sectors.map((s) => <span key={s} className="cell-chip">{s}</span>)
                        ) : (
                          <span className="cell-chip">Open to all sectors</span>
                        )}
                      </div>
                    </section>

                    {hasGuide && (
                      <section className="cell-panel flex flex-col items-stretch sm:flex-row">
                        <div className="flex flex-1 items-center gap-2.5 px-4 py-3">
                          <Sparkles className="h-4 w-4 shrink-0 text-brand" />
                          <div>
                            <p className="font-semibold">Guide material attached</p>
                            <p className="text-xs text-slate-600">A video walkthrough or preparation document is available.</p>
                          </div>
                        </div>
                        <button type="button" onClick={() => setViewModalTab('contact')} className="cell-btn cell-btn-primary">
                          Open guide <ChevronRight />
                        </button>
                      </section>
                    )}
                  </>
                )}

                {/* TAB 2: FINANCIAL TERMS */}
                {viewModalTab === 'terms' && (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <section className="cell-panel">
                      <div className="cell-subtitle">Financing envelope</div>
                      <dl className="cell-kv">
                        <div><dt>Maximum funding</dt><dd className="font-mono">{viewingOpportunity.maxFunding}</dd></div>
                        {typeof viewingOpportunity.loanRate === 'number' && (
                          <div><dt>Annual interest</dt><dd className="font-mono text-success">{viewingOpportunity.loanRate}% p.a.</dd></div>
                        )}
                        {typeof viewingOpportunity.grantCoFundingPct === 'number' && (
                          <div><dt>Co-funding required</dt><dd className="font-mono text-warning">{viewingOpportunity.grantCoFundingPct}%</dd></div>
                        )}
                        <div><dt>Category</dt><dd>{viewingOpportunity.category}</dd></div>
                      </dl>
                    </section>

                    <section className="cell-panel">
                      <div className="cell-subtitle">Tenor &amp; collateral</div>
                      <dl className="cell-kv">
                        <div><dt>Term</dt><dd className="font-mono">{viewingOpportunity.loanTerm ? `${viewingOpportunity.loanTerm} months` : 'Flexible'}</dd></div>
                        <div><dt>Grace period</dt><dd className="font-mono">{viewingOpportunity.loanGrace ? `${viewingOpportunity.loanGrace} months` : 'Standard'}</dd></div>
                        <div>
                          <dt>Collateral</dt>
                          <dd className={viewingOpportunity.collateralRequired ? 'text-warning' : 'text-success'}>
                            {viewingOpportunity.collateralRequired ? 'Required' : 'Not required'}
                          </dd>
                        </div>
                        {viewingOpportunity.collateralRequired && (meta.collateralDescription || viewingOpportunity.collateralType) && (
                          <div><dt>Collateral terms</dt><dd className="!font-normal">{meta.collateralDescription || viewingOpportunity.collateralType}</dd></div>
                        )}
                      </dl>
                    </section>
                  </div>
                )}

                {/* TAB 3: CRITERIA */}
                {viewModalTab === 'eligibility' && (
                  <section className="cell-panel overflow-x-auto">
                    <table className="cell-table">
                      <thead>
                        <tr><th>Criterion</th><th>Requirement</th><th>Note</th></tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td className="font-semibold">Minimum annual revenue</td>
                          <td className="font-mono font-semibold">{formatRWF(viewingOpportunity.minRevenue || 0)}</td>
                          <td className="text-slate-600">≈ {formatRWF(Math.round((viewingOpportunity.minRevenue || 0) / 12))} / month</td>
                        </tr>
                        <tr>
                          <td className="font-semibold">Business health score</td>
                          <td className="font-mono font-semibold text-success">{viewingOpportunity.minHealthScore || 50} / 100</td>
                          <td className="text-slate-600">Financial consistency</td>
                        </tr>
                        <tr>
                          <td className="font-semibold">Loan readiness score</td>
                          <td className="font-mono font-semibold text-brand">{viewingOpportunity.minReadinessScore || 60}%</td>
                          <td className="text-slate-600">Audit &amp; documentation</td>
                        </tr>
                        <tr>
                          <td className="font-semibold">Business age</td>
                          <td className="font-mono font-semibold">{viewingOpportunity.minAge ? `${viewingOpportunity.minAge} months` : 'Startups welcome'}</td>
                          <td className="text-slate-600">Time operating</td>
                        </tr>
                        <tr>
                          <td className="font-semibold">RDB registration</td>
                          <td className="font-semibold">{viewingOpportunity.registrationRequired ? 'Required' : 'Optional'}</td>
                          <td className="text-slate-600">{viewingOpportunity.registrationRequired ? 'RDB certificate' : 'Informal businesses OK'}</td>
                        </tr>
                        <tr>
                          <td className="font-semibold">RRA tax compliance</td>
                          <td className="font-semibold">{viewingOpportunity.taxCompliance ? 'Required' : 'Not required'}</td>
                          <td className="text-slate-600">{viewingOpportunity.taxCompliance ? 'Tax clearance certificate' : '—'}</td>
                        </tr>
                      </tbody>
                    </table>
                  </section>
                )}

                {/* TAB 4: REQUIRED DOCUMENTS */}
                {viewModalTab === 'docs' && (
                  <section className="cell-panel overflow-x-auto">
                    <table className="cell-table">
                      <thead>
                        <tr><th className="w-12 text-right">#</th><th>Document</th><th>Status</th></tr>
                      </thead>
                      <tbody>
                        {(viewingOpportunity.requiredDocs || []).length === 0 ? (
                          <tr>
                            <td colSpan={3} className="py-8 text-center text-slate-500">
                              No specific documents. SMEs apply with their standard Elevata business profile.
                            </td>
                          </tr>
                        ) : (
                          viewingOpportunity.requiredDocs.map((doc, idx) => (
                            <tr key={doc + idx}>
                              <td className="text-right font-mono text-slate-500">{idx + 1}</td>
                              <td>
                                <span className="flex items-center gap-2 font-semibold">
                                  <span className="text-brand">{getDocIcon(doc)}</span> {doc}
                                </span>
                              </td>
                              <td><StatusBadge label="Required" tone="success" size="sm" icon={null} /></td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </section>
                )}

                {/* TAB 5: HOW TO APPLY, GUIDE & CONTACT */}
                {viewModalTab === 'contact' && (
                  <>
                    {videoUrl && (
                      <section className="cell-panel">
                        <div className="cell-subtitle"><span className="flex items-center gap-1.5"><Video /> Video walkthrough</span></div>
                        <VideoPreviewPlayer url={videoUrl} title={`${viewingOpportunity.title} - Video Walkthrough`} />
                      </section>
                    )}

                    {guideDoc && (
                      <section className="cell-panel">
                        <div className="cell-subtitle"><span className="flex items-center gap-1.5"><FileText /> Guide document</span></div>
                        <GuideDocumentCard document={guideDoc} className="!border-0" />
                      </section>
                    )}

                    <section className="cell-panel">
                      <div className="cell-subtitle"><span className="flex items-center gap-1.5"><Send /> How to apply</span></div>
                      <dl className="cell-kv">
                        <div><dt>Channel</dt><dd className="font-mono">{String(appMethod || 'elevata').toUpperCase()}</dd></div>
                        {Boolean(appInstructions) && (
                          <div><dt>Instructions</dt><dd className="!font-normal"><FormattedText text={appInstructions} /></dd></div>
                        )}
                        {Boolean(appExternalUrl) && (
                          <div>
                            <dt>Application portal</dt>
                            <dd className="flex flex-wrap items-center justify-between gap-2">
                              <span className="truncate font-mono text-xs">{appExternalUrl}</span>
                              <a href={appExternalUrl} target="_blank" rel="noreferrer" className="cell-btn cell-btn-primary cell-btn-sm">
                                Open <ExternalLink />
                              </a>
                            </dd>
                          </div>
                        )}
                      </dl>
                    </section>

                    <section className="cell-panel">
                      <div className="cell-subtitle">Publishing institution</div>
                      <dl className="cell-kv">
                        <div><dt>Institution</dt><dd>{publisher?.institutionName || viewingOpportunity.institution}</dd></div>
                        {publisher?.representativeName && <div><dt>Lead officer</dt><dd>{publisher.representativeName}</dd></div>}
                        {publisher?.operatingScope && <div><dt>Operating scope</dt><dd>{publisher.operatingScope}</dd></div>}
                      </dl>
                      {(publisher?.phone || publisher?.email || publisher?.website) && (
                        <div className="flex flex-wrap border-t border-slate-300">
                          {publisher?.phone && (
                            <a href={`tel:${publisher.phone}`} className="cell-btn cell-btn-white border-r border-slate-300">
                              <Phone /> {publisher.phone}
                            </a>
                          )}
                          {publisher?.email && (
                            <a href={`mailto:${publisher.email}`} className="cell-btn cell-btn-white border-r border-slate-300">
                              <Mail /> Email officer
                            </a>
                          )}
                          {publisher?.website && (
                            <a href={publisher.website} target="_blank" rel="noreferrer" className="cell-btn cell-btn-white border-r border-slate-300">
                              <Globe /> Website
                            </a>
                          )}
                        </div>
                      )}
                    </section>
                  </>
                )}

                {/* TAB 6: MATCHED SMES & APPLICATIONS */}
                {viewModalTab === 'matches' && (
                  <>
                    <section className="cell-panel">
                      <div className="cell-subtitle">Applications received ({viewingOppApplications.length})</div>
                      <div className="overflow-x-auto">
                        <table className="cell-table">
                          <thead>
                            <tr><th>Applicant</th><th>Sector</th><th className="text-right">Readiness</th><th className="text-right">Requested</th><th>Status</th></tr>
                          </thead>
                          <tbody>
                            {viewingOppApplications.length === 0 ? (
                              <tr>
                                <td colSpan={5} className="py-8 text-center text-slate-500">
                                  No applications yet. Matched businesses appear here once they apply.
                                </td>
                              </tr>
                            ) : (
                              viewingOppApplications.map((app) => (
                                <tr key={app.id}>
                                  <td className="font-semibold">{app.smeName}</td>
                                  <td>{app.smeSector}</td>
                                  <td className="text-right font-mono font-semibold text-brand">{app.smeReadiness}%</td>
                                  <td className="text-right font-mono font-semibold">{app.requestedAmount ? formatRWF(app.requestedAmount) : 'Standard'}</td>
                                  <td><StatusBadge status={app.status} size="sm" /></td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </section>

                    <section className="cell-panel">
                      <div className="cell-subtitle">Top matching SMEs ({highlyQualifiedCount} highly qualified)</div>
                      <div className="overflow-x-auto">
                        <table className="cell-table">
                          <thead>
                            <tr><th>Business</th><th>Sector</th><th className="text-right">Health</th><th className="text-right">Fit</th></tr>
                          </thead>
                          <tbody>
                            {viewingOppMatchedSmes.length === 0 && (
                              <tr><td colSpan={4} className="py-8 text-center text-slate-500">No businesses to match yet.</td></tr>
                            )}
                            {viewingOppMatchedSmes.slice(0, 6).map((sme) => (
                              <tr key={sme.id}>
                                <td className="font-semibold">{sme.name}</td>
                                <td>{businessSectorLabel(sme)}</td>
                                <td className="text-right font-mono">{sme.healthScore}%</td>
                                <td className={`text-right font-mono font-semibold ${sme.status === 'Highly Qualified' ? 'text-success' : sme.status === 'Needs Minor Improvements' ? 'text-warning' : 'text-danger'}`}>
                                  {sme.matchPercent}%
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </section>
                  </>
                )}
              </div>

              {/* Footer actions */}
              <div className="flex flex-col border-t border-slate-400 sm:flex-row sm:justify-between">
                <button
                  type="button"
                  onClick={() => {
                    const opp = viewingOpportunity;
                    setViewingOpportunity(null);
                    handleCreateTrainingForOpp(opp);
                  }}
                  className="cell-btn cell-btn-warning"
                >
                  <GraduationCap /> Schedule training
                </button>
                <div className="flex">
                  <button
                    type="button"
                    onClick={() => {
                      const opp = viewingOpportunity;
                      setViewingOpportunity(null);
                      handleOpenEditOpportunity(opp);
                    }}
                    className="cell-btn cell-btn-white flex-1 border-l border-slate-300"
                  >
                    <Edit3 /> Edit
                  </button>
                  <button type="button" onClick={() => setViewingOpportunity(null)} className="cell-btn cell-btn-dark flex-1">
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* SELECT OPPORTUNITY TYPE POPUP MODAL */}
      <SelectOpportunityTypeModal
        isOpen={isTypeModalOpen}
        onClose={() => setIsTypeModalOpen(false)}
        onSelectType={(type, category) => {
          setSelectedOppType(type);
          setSelectedOppCategory(category);
          setIsTypeModalOpen(false);
          setViewMode('create_form');
        }}
      />

      {/* SCHEDULE VIRTUAL TRAINING MASTERCLASS MODAL (SHARED REUSABLE FORM) */}
      <ScheduleTrainingModal
        isOpen={isTrainingModalOpen}
        onClose={() => {
          setIsTrainingModalOpen(false);
          setTrainingPrefill(null);
        }}
        initialData={trainingPrefill}
        onSuccess={(title) => {
          triggerToast(`Virtual Training "${title}" scheduled successfully.`);
        }}
      />

      {/* LIVE VIRTUAL TRAINING DELIVERY MODAL (HOST / TRAINER WORKSPACE) */}
      {activeDeliveryTraining && (
        <VirtualTrainingDeliveryModal
          training={activeDeliveryTraining}
          onClose={() => setActiveDeliveryTraining(null)}
          onComplete={() => {
            triggerToast('Training session concluded. Certificates issued to all attendees.', 'success');
          }}
        />
      )}
    </div>
  );
}
