import { useState, useMemo, useEffect, useRef } from 'react';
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
import { Button, StatusBadge } from '../assets/components/ui';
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
      const sectorMatch = (selectedOpp.sectors || []).includes(sme.sector);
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

      const sectorMatch = (viewingOpportunity.sectors || []).includes(sme.sector);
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
                  <td>{sme.sector}</td>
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
            className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-modal"
          >
            <div className="flex shrink-0 items-center justify-between gap-4 border-b border-line px-6 py-5">
              <div className="flex min-w-0 items-center gap-3.5">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                  <Edit3 className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <h2 className="truncate text-lg font-semibold text-ink">Edit opportunity</h2>
                  <p className="truncate text-sm text-slate-500">{editingOpportunity.title}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingOpportunity(null)}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-surface hover:text-ink"
                aria-label="Close edit opportunity dialog"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto bg-surface px-6 py-6">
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

            <div className="flex shrink-0 items-center justify-end gap-2 border-t border-line bg-white px-6 py-4">
              <Button variant="secondary" type="button" onClick={() => setEditingOpportunity(null)}>
                Cancel
              </Button>
              <Button type="submit" loading={isSavingOpportunity} leftIcon={<Check />}>
                Save changes
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* DETAILED PUBLISHED OPPORTUNITY VIEW MODAL (INSPECT PUBLISHED OPPORTUNITIES) */}
      {/* ========================================================================= */}
      {viewingOpportunity && (
        <div className="fixed inset-0 z-[80] flex items-start justify-center p-3 sm:p-6 bg-slate-900/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white border border-slate-300 rounded-2xl shadow-2xl max-w-4xl w-full my-4 sm:my-8 animate-in zoom-in-95 duration-150">
            
            {/* Modal Header */}
            <div className="p-5 sm:p-6 border-b border-slate-200 bg-slate-50/70 flex items-start justify-between gap-4">
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-white px-2 py-0.5 text-xs font-medium text-body ring-1 ring-line">
                    {viewingOpportunity.category}
                  </span>
                  <StatusBadge status={viewingOpportunity.status || 'Active'} size="sm" />
                  {viewingOpportunity.createdAt && (
                    <span className="text-xs text-slate-400 font-mono">
                      Published: {viewingOpportunity.createdAt.split('T')[0]}
                    </span>
                  )}
                </div>

                <h2 className="text-lg sm:text-xl font-bold text-slate-900 font-heading">
                  {viewingOpportunity.title}
                </h2>

                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 font-medium">
                  <span className="flex items-center gap-1 text-slate-700">
                    <Building2 className="w-3.5 h-3.5 text-brand" />
                    <span>{viewingOpportunity.institution}</span>
                  </span>
                  {viewingOpportunity.publisher?.representativeName && (
                    <span>· Lead: {viewingOpportunity.publisher.representativeName}</span>
                  )}
                  {viewingOpportunity.publisher?.operatingScope && (
                    <span>· Scope: {viewingOpportunity.publisher.operatingScope}</span>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setViewingOpportunity(null)}
                className="shrink-0 rounded-lg p-2 text-slate-400 transition hover:bg-white hover:text-ink"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Stats Metric Strips */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 p-4 bg-white border-b border-slate-100 text-xs">
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80">
                <span className="text-xs font-bold text-slate-400 uppercase block">Max Financing</span>
                <span className="text-sm font-bold text-slate-900 font-mono block mt-0.5">
                  {viewingOpportunity.maxFunding || 'Not Specified'}
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80">
                <span className="text-xs font-bold text-slate-400 uppercase block">Closing Deadline</span>
                <span className="text-sm font-bold text-slate-900 font-mono block mt-0.5">
                  {viewingOpportunity.deadline || 'Open Enrollment'}
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80">
                <span className="text-xs font-bold text-slate-400 uppercase block">Applications</span>
                <span className="text-sm font-bold text-emerald-700 font-mono block mt-0.5">
                  {viewingOpportunity.applicationsCount || viewingOppApplications.length || 0} Submitted
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80">
                <span className="text-xs font-bold text-slate-400 uppercase block">Min Readiness</span>
                <span className="text-sm font-bold text-brand font-mono block mt-0.5">
                  {viewingOpportunity.minReadinessScore || 60}% Score
                </span>
              </div>
            </div>

            {/* Modal Folder Navigation Tabs */}
            <div className="flex items-center overflow-x-auto border-b border-slate-200 px-5 sm:px-6 bg-slate-50/50 space-x-2 text-xs">
              {[
                { id: 'overview', label: 'Program Overview', icon: <Info className="w-3.5 h-3.5" /> },
                { id: 'terms', label: 'Financial & Terms', icon: <Coins className="w-3.5 h-3.5" /> },
                { id: 'eligibility', label: 'Underwriting Criteria', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
                { id: 'docs', label: `Required Documents (${(viewingOpportunity.requiredDocs || []).length})`, icon: <FileText className="w-3.5 h-3.5" /> },
                {
                  id: 'contact',
                  label: `How to Apply & Contact${(viewingOpportunity.videoUrl || (viewingOpportunity.metadata as any)?.videoUrl || viewingOpportunity.guideDocument || (viewingOpportunity.metadata as any)?.guideDocument) ? ' (Guide Attached)' : ''}`,
                  icon: <Building2 className="w-3.5 h-3.5" />
                },
                { id: 'matches', label: `Matched SMEs & Apps (${viewingOppMatchedSmes.filter(s => s.status === 'Highly Qualified').length})`, icon: <Users className="w-3.5 h-3.5" /> }
              ].map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setViewModalTab(tab.id as any)}
                  className={`py-3 px-3 font-semibold border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                    viewModalTab === tab.id
                      ? 'border-brand text-brand font-bold bg-white'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>

            {/* Modal Full Scrollable Body */}
            <div className="p-5 sm:p-6 space-y-5 text-slate-700 text-xs flex-1">
              
              {/* TAB 1: OVERVIEW & DESCRIPTION */}
              {viewModalTab === 'overview' && (
                <div className="space-y-5">
                  {((viewingOpportunity.metadata as any)?.bannerImage || (viewingOpportunity.metadata as any)?.imageUrl) && (
                    <div className="w-full h-44 sm:h-56 rounded-xl overflow-hidden border border-slate-200/80 bg-slate-900 shadow-sm">
                      <img
                        src={(viewingOpportunity.metadata as any)?.bannerImage || (viewingOpportunity.metadata as any)?.imageUrl}
                        alt={viewingOpportunity.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}

                  <div>
                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-brand" />
                      <span>Detailed Opportunity Description</span>
                    </h3>
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 leading-relaxed">
                      {viewingOpportunity.description ? (
                        <FormattedText text={viewingOpportunity.description} />
                      ) : (
                        <p className="text-slate-400 italic">No detailed description provided.</p>
                      )}
                    </div>
                  </div>

                  {viewingOpportunity.benefits && (
                    <div>
                      <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-emerald-600" />
                        <span>Key Program Benefits & Incentives</span>
                      </h3>
                      <div className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-200/70 text-slate-800 leading-relaxed">
                        <FormattedText text={viewingOpportunity.benefits} />
                      </div>
                    </div>
                  )}

                  <div>
                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2">
                      Targeted Business Sectors
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {(viewingOpportunity.sectors || []).length > 0 ? (
                        viewingOpportunity.sectors.map((s, idx) => (
                          <span
                            key={idx}
                            className="px-3 py-1 bg-white border border-slate-200 rounded-full font-semibold text-slate-700 text-xs shadow-sm"
                          >
                            {s}
                          </span>
                        ))
                      ) : (
                        <span className="px-3 py-1 bg-slate-100 text-slate-600 rounded-full text-xs font-semibold">
                          Open to All Industry Sectors
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Guide Accessories notification strip if present */}
                  {Boolean(
                    viewingOpportunity.videoUrl ||
                    (viewingOpportunity.metadata as any)?.videoUrl ||
                    viewingOpportunity.guideDocument ||
                    (viewingOpportunity.metadata as any)?.guideDocument
                  ) && (
                    <div className="p-3.5 rounded-xl bg-gradient-to-r from-sky-50 via-brand-soft/40 to-slate-50 border border-sky-200/80 flex items-center justify-between gap-3 shadow-sm">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-brand/10 text-brand flex items-center justify-center font-bold shrink-0 border border-brand/20">
                          <Sparkles className="w-4 h-4 text-brand" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-slate-800 text-xs">Official Guide Accessories Attached</p>
                          <p className="text-xs text-slate-500">Video walkthrough and preparation documentation available in the dedicated tab.</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setViewModalTab('guide')}
                        className="px-3 py-1.5 text-xs font-bold text-white bg-brand hover:bg-brand-hover rounded-lg transition-colors cursor-pointer shrink-0 shadow-sm flex items-center gap-1"
                      >
                        <span>View Guide Tab</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: FINANCIAL & TERMS */}
              {viewModalTab === 'terms' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                      <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider border-b border-slate-200 pb-2">
                        Financing Envelope
                      </h4>
                      <div className="flex justify-between items-center py-1">
                        <span className="text-slate-500">Maximum Funding:</span>
                        <span className="font-bold text-slate-900 font-mono text-sm">{viewingOpportunity.maxFunding}</span>
                      </div>
                      {typeof viewingOpportunity.loanRate === 'number' && (
                        <div className="flex justify-between items-center py-1">
                          <span className="text-slate-500">Annual Interest Rate:</span>
                          <span className="font-bold text-emerald-700 font-mono">{viewingOpportunity.loanRate}% p.a.</span>
                        </div>
                      )}
                      {typeof viewingOpportunity.grantCoFundingPct === 'number' && (
                        <div className="flex justify-between items-center py-1">
                          <span className="text-slate-500">Co-funding Required:</span>
                          <span className="font-bold text-amber-700 font-mono">{viewingOpportunity.grantCoFundingPct}%</span>
                        </div>
                      )}
                      <div className="flex justify-between items-center py-1">
                        <span className="text-slate-500">Disbursement Category:</span>
                        <span className="font-semibold text-slate-800">{viewingOpportunity.category}</span>
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                      <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider border-b border-slate-200 pb-2">
                        Tenor & Collateral Structuring
                      </h4>
                      <div className="flex justify-between items-center py-1">
                        <span className="text-slate-500">Financing Tenor / Term:</span>
                        <span className="font-bold text-slate-900 font-mono">
                          {viewingOpportunity.loanTerm ? `${viewingOpportunity.loanTerm} Months` : 'Flexible Term'}
                        </span>
                      </div>
                      <div className="flex justify-between items-center py-1">
                        <span className="text-slate-500">Grace Period:</span>
                        <span className="font-bold text-slate-900 font-mono">
                          {viewingOpportunity.loanGrace ? `${viewingOpportunity.loanGrace} Months` : 'Standard Grace Period'}
                        </span>
                      </div>
                      <div className="flex justify-between items-start py-1">
                        <span className="text-slate-500">Collateral Required:</span>
                        <span className={`font-bold text-right ${viewingOpportunity.collateralRequired ? 'text-amber-700' : 'text-emerald-700'}`}>
                          {viewingOpportunity.collateralRequired ? 'Required' : 'No Collateral Required'}
                        </span>
                      </div>
                      {viewingOpportunity.collateralRequired && ((viewingOpportunity.metadata as any)?.collateralDescription || viewingOpportunity.collateralType) && (
                        <div className="bg-white p-2.5 rounded-lg border border-slate-200 text-xs text-slate-700 mt-1">
                          <span className="text-xs font-bold text-slate-400 uppercase block mb-0.5">Collateral Terms:</span>
                          <p className="leading-relaxed">{(viewingOpportunity.metadata as any)?.collateralDescription || viewingOpportunity.collateralType}</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: UNDERWRITING CRITERIA */}
              {viewModalTab === 'eligibility' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-xs font-bold text-slate-400 uppercase block">Min Annual Revenue</span>
                      <span className="text-sm font-bold text-slate-900 font-mono block mt-1">
                        {formatRWF(viewingOpportunity.minRevenue || 0)}
                      </span>
                      <span className="text-xs text-slate-400 mt-0.5 block">or {formatRWF(Math.round((viewingOpportunity.minRevenue || 0) / 12))} / month</span>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-xs font-bold text-slate-400 uppercase block">Min Business Health Score</span>
                      <span className="text-sm font-bold text-emerald-700 font-mono block mt-1">
                        {viewingOpportunity.minHealthScore || 50} / 100
                      </span>
                      <span className="text-xs text-slate-400 mt-0.5 block">Financial consistency metric</span>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-xs font-bold text-slate-400 uppercase block">Min Loan Readiness Score</span>
                      <span className="text-sm font-bold text-brand font-mono block mt-1">
                        {viewingOpportunity.minReadinessScore || 60}% Readiness
                      </span>
                      <span className="text-xs text-slate-400 mt-0.5 block">Audit & documentation score</span>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-xs font-bold text-slate-400 uppercase block">Business Age Minimum</span>
                      <span className="text-sm font-bold text-slate-900 font-mono block mt-1">
                        {viewingOpportunity.minAge ? `${viewingOpportunity.minAge} Months Operating` : 'Open to Startups'}
                      </span>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-xs font-bold text-slate-400 uppercase block">RDB Legal Registration</span>
                      <span className={`text-sm font-bold block mt-1 ${viewingOpportunity.registrationRequired ? 'text-slate-900' : 'text-slate-500'}`}>
                        {viewingOpportunity.registrationRequired ? 'Mandatory RDB Certificate' : 'Optional / Informal OK'}
                      </span>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-xs font-bold text-slate-400 uppercase block">RRA Tax Compliance</span>
                      <span className={`text-sm font-bold block mt-1 ${viewingOpportunity.taxCompliance ? 'text-slate-900' : 'text-slate-500'}`}>
                        {viewingOpportunity.taxCompliance ? 'Tax Clearance Required' : 'Not Required'}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: REQUIRED DOCUMENTS */}
              {viewModalTab === 'docs' && (
                <div className="space-y-4">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-brand" />
                    <span>Mandatory Verification Documents</span>
                  </h3>

                  {(viewingOpportunity.requiredDocs || []).length === 0 ? (
                    <div className="p-6 text-center text-slate-400 bg-slate-50 rounded-xl border border-slate-200">
                      <FileText className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                      <p className="font-semibold text-xs text-slate-600">No specific documents specified</p>
                      <p className="text-xs mt-0.5">SMEs can apply directly with their standard Elevata business profile.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {viewingOpportunity.requiredDocs.map((doc, idx) => (
                        <div
                          key={idx}
                          className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3 hover:bg-slate-100/70 transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-8 h-8 rounded-lg bg-sky-50 text-info flex items-center justify-center font-bold shrink-0 border border-sky-200">
                              {getDocIcon(doc)}
                            </div>
                            <div className="min-w-0">
                              <span className="font-semibold text-slate-900 text-xs block truncate">{doc}</span>
                              <span className="text-xs text-slate-400">Mandatory Verification File</span>
                            </div>
                          </div>
                          <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-mono font-bold text-xs border border-emerald-200 shrink-0">
                            Required
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 5: HOW TO APPLY & CONTACT (INCLUDING GUIDE ACCESSORIES) */}
              {viewModalTab === 'contact' && (
                <div className="space-y-5 animate-in fade-in duration-150">
                  {/* Official Guidance Video & Document (if attached) */}
                  {(() => {
                    const videoUrl = viewingOpportunity.videoUrl || (viewingOpportunity.metadata as any)?.videoUrl;
                    const guideDoc = viewingOpportunity.guideDocument || (viewingOpportunity.metadata as any)?.guideDocument;

                    if (!videoUrl && !guideDoc) return null;

                    return (
                      <div className="space-y-4">
                        {/* Header Banner */}
                        <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-sky-50 via-brand-soft/40 to-white border border-sky-200/80 shadow-sm">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-xl bg-brand/10 text-brand flex items-center justify-center font-bold border border-brand/20 shrink-0">
                                <Sparkles className="w-5 h-5 text-brand" />
                              </div>
                              <div>
                                <h3 className="text-sm font-bold text-slate-900">
                                  Official Applicant Guidance &amp; Explainer Resources
                                </h3>
                                <p className="text-xs text-slate-500">
                                  Preparation materials provided by {viewingOpportunity.institution || 'the issuing institution'}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
                              {guideDoc && (
                                <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-white text-emerald-700 border border-emerald-200 shadow-sm flex items-center gap-1.5">
                                  <FileText className="w-3.5 h-3.5 text-emerald-600" /> Guide Document
                                </span>
                              )}
                              {videoUrl && (
                                <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-white text-brand-strong border border-brand-line shadow-sm flex items-center gap-1.5">
                                  <Video className="w-3.5 h-3.5 text-brand" /> Video Explainer
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Interactive Video Preview Player */}
                        {videoUrl && (
                          <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 space-y-2.5 shadow-sm">
                            <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                              <Video className="w-4 h-4 text-brand" />
                              <span>Program Video Walkthrough</span>
                            </span>
                            <VideoPreviewPlayer
                              url={videoUrl}
                              title={`${viewingOpportunity.title} - Video Walkthrough`}
                            />
                          </div>
                        )}

                        {/* Guide Document Card */}
                        {guideDoc && (
                          <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 space-y-2.5 shadow-sm">
                            <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                              <FileText className="w-4 h-4 text-brand" />
                              <span>Downloadable Guidelines &amp; Documentation</span>
                            </span>
                            <GuideDocumentCard
                              document={guideDoc}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {/* Application Method & Delivery Channel Box */}
                  {(() => {
                    const appMethodRaw = (viewingOpportunity.metadata as any)?.applicationMethod;
                    const appMethod = typeof appMethodRaw === 'object' && appMethodRaw !== null
                      ? (appMethodRaw.type || 'elevata')
                      : (typeof appMethodRaw === 'string' && appMethodRaw ? appMethodRaw : 'elevata');
                    
                    const appInstructions = (typeof appMethodRaw === 'object' && appMethodRaw?.instructions)
                      || (viewingOpportunity.metadata as any)?.applicationInstructions;
                    
                    const appExternalUrl = (typeof appMethodRaw === 'object' && appMethodRaw?.externalUrl)
                      || (viewingOpportunity.metadata as any)?.externalApplicationUrl;

                    return (
                      <div className="p-4 sm:p-5 rounded-2xl bg-sky-50/60 border border-sky-200/80 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                            <Send className="w-4 h-4 text-brand" />
                            <span>Application Delivery Channel</span>
                          </span>
                          <span className="px-3 py-1 rounded text-xs font-mono font-bold bg-white text-slate-800 border border-slate-200 shadow-sm">
                            {String(appMethod || 'elevata').toUpperCase()}
                          </span>
                        </div>

                        {Boolean(appInstructions) && (
                          <div className="p-3.5 bg-white rounded-xl border border-sky-100 text-slate-700 leading-relaxed text-xs">
                            <span className="text-xs font-bold text-slate-400 uppercase block mb-1">Publisher Instructions:</span>
                            <FormattedText text={appInstructions} />
                          </div>
                        )}

                        {Boolean(appExternalUrl) && (
                          <div className="p-3.5 bg-white rounded-xl border border-sky-100 flex items-center justify-between gap-3 flex-wrap">
                            <div className="min-w-0">
                              <span className="text-xs font-bold text-slate-400 uppercase block">Official Application Portal:</span>
                              <span className="text-xs font-mono text-slate-800 truncate block">{appExternalUrl}</span>
                            </div>
                            <a
                              href={appExternalUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="px-3.5 py-1.5 bg-brand hover:bg-brand-hover text-white text-xs font-bold rounded-lg transition flex items-center gap-1.5 shrink-0 shadow-sm"
                            >
                              <span>Open External Link</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {/* Financial Institution & Desk Profile */}
                  <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                    <span className="text-xs font-bold text-slate-900 uppercase tracking-wider block border-b border-slate-200 pb-2">
                      Publishing Institution &amp; Officer Desk
                    </span>

                    <div className="space-y-1">
                      <p className="text-sm font-bold text-slate-900">{viewingOpportunity.publisher?.institutionName || viewingOpportunity.institution}</p>
                      {viewingOpportunity.publisher?.representativeName && (
                        <p className="text-xs text-slate-600">Lead Officer / Desk: <strong className="text-slate-800">{viewingOpportunity.publisher.representativeName}</strong></p>
                      )}
                      {viewingOpportunity.publisher?.operatingScope && (
                        <p className="text-xs text-slate-500">Operating Scope: {viewingOpportunity.publisher.operatingScope}</p>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-200/80">
                      {viewingOpportunity.publisher?.phone && (
                        <a
                          href={`tel:${viewingOpportunity.publisher.phone}`}
                          className="flex items-center gap-1.5 rounded-lg bg-white border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition shadow-sm"
                        >
                          <Phone className="h-3.5 w-3.5 text-brand" />
                          <span>{viewingOpportunity.publisher.phone}</span>
                        </a>
                      )}
                      {viewingOpportunity.publisher?.email && (
                        <a
                          href={`mailto:${viewingOpportunity.publisher.email}`}
                          className="flex items-center gap-1.5 rounded-lg bg-white border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition shadow-sm"
                        >
                          <Mail className="h-3.5 w-3.5 text-brand" />
                          <span>Email Officer</span>
                        </a>
                      )}
                      {viewingOpportunity.publisher?.website && (
                        <a
                          href={viewingOpportunity.publisher.website}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1.5 rounded-lg bg-white border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition shadow-sm"
                        >
                          <Globe className="h-3.5 w-3.5 text-brand" />
                          <span>Web Portal</span>
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 5: MATCHED SMES & APPLICATIONS */}
              {viewModalTab === 'matches' && (
                <div className="space-y-5">
                  <div>
                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2 flex items-center justify-between">
                      <span>Received Applications for this Program ({viewingOppApplications.length})</span>
                    </h3>

                    {viewingOppApplications.length === 0 ? (
                      <p className="text-slate-400 text-xs italic bg-slate-50 p-4 rounded-xl border border-slate-200">
                        No applications submitted for this opportunity yet. Matched businesses will appear here upon submission.
                      </p>
                    ) : (
                      <div className="overflow-x-auto border border-slate-200 rounded-xl bg-white">
                        <table className="w-full text-xs text-left border-collapse">
                          <thead>
                            <tr className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200 text-xs uppercase">
                              <th className="py-2.5 px-3">Applicant Name</th>
                              <th className="py-2.5 px-3">Sector</th>
                              <th className="py-2.5 px-3">Readiness</th>
                              <th className="py-2.5 px-3">Requested Amount</th>
                              <th className="py-2.5 px-3">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {viewingOppApplications.map(app => (
                              <tr key={app.id} className="hover:bg-slate-50/70">
                                <td className="py-2.5 px-3 font-semibold text-slate-900">{app.smeName}</td>
                                <td className="py-2.5 px-3 text-slate-600">{app.smeSector}</td>
                                <td className="py-2.5 px-3 font-mono font-bold text-brand">{app.smeReadiness}%</td>
                                <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                                  {app.requestedAmount ? formatRWF(app.requestedAmount) : 'Standard'}
                                </td>
                                <td className="py-2.5 px-3">
                                  <span className="px-2 py-0.5 rounded text-xs font-bold bg-sky-50 text-info border border-sky-200">
                                    {app.status}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  <div>
                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2">
                      Top Qualified SMEs Matching This Opportunity ({viewingOppMatchedSmes.filter(s => s.status === 'Highly Qualified').length} businesses)
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {viewingOppMatchedSmes.slice(0, 6).map(sme => (
                        <div
                          key={sme.id}
                          className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <span className="font-semibold text-slate-900 text-xs block truncate">{sme.name}</span>
                            <span className="text-xs text-slate-500">{sme.sector} · Health {sme.healthScore}%</span>
                          </div>
                          <span className={`px-2 py-0.5 rounded text-xs font-bold shrink-0 border ${
                            sme.status === 'Highly Qualified'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}>
                            {sme.matchPercent}% Fit
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer Actions */}
            <div className="p-4 sm:p-5 border-t border-slate-200 bg-slate-50/80 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-2 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => {
                    const opp = viewingOpportunity;
                    setViewingOpportunity(null);
                    handleCreateTrainingForOpp(opp);
                  }}
                  className="inline-flex h-10 items-center gap-2 rounded-lg border border-line bg-white px-4 text-sm font-semibold text-body shadow-sm transition hover:border-slate-300 hover:text-ink"
                >
                  <GraduationCap className="w-4 h-4 text-brand" />
                  <span>Schedule Masterclass</span>
                </button>

              </div>

              <button
                type="button"
                onClick={() => setViewingOpportunity(null)}
                className="inline-flex h-10 items-center self-end rounded-lg bg-brand px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-hover sm:self-auto"
              >
                Close View
              </button>
            </div>
          </div>
        </div>
      )}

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
