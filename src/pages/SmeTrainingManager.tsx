import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calendar,
  Users,
  Award,
  BookOpen,
  Search,
  CheckCircle2,
  Radio,
  Sparkles,
  ExternalLink,
  Printer,
  Building2,
  GraduationCap,
  CalendarPlus,
  PlayCircle,
  Globe,
  X,
  Check,
  CheckCircle,
  LayoutGrid,
  List,
  Clock,
  ShieldCheck
} from 'lucide-react';
import { Training, useApp } from '../context/AppContext';
import VirtualTrainingAttendeeModal from '../assets/components/VirtualTrainingAttendeeModal';
import { stripFormattedText } from '../assets/components/ui/FormattedText';
import { StatusBadge } from '../assets/components/ui';
import BackToQuickActions from '../assets/components/BackToQuickActions';

export type TrainingTab = 'all' | 'enrolled' | 'live' | 'certificates';

export default function SmeTrainingManager() {
  const {
    activeSme,
    trainings,
    toggleTrainingEnrollment,
    joinTraining
  } = useApp();

  const [activeTab, setActiveTab] = useState<TrainingTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sectorFilter, setSectorFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [attendingTraining, setAttendingTraining] = useState<Training | null>(null);
  const [previewCertTraining, setPreviewCertTraining] = useState<Training | null>(null);
  const [showAttentionBanner, setShowAttentionBanner] = useState(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Filtered trainings: search query, sector filter, status filter
  const allScheduledTrainings = trainings.filter(t => {
    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = t.title.toLowerCase().includes(q);
      const matchDesc = t.description?.toLowerCase().includes(q);
      const matchSpeaker = t.speaker?.toLowerCase().includes(q);
      const matchOrg = t.speakerOrg?.toLowerCase().includes(q);
      if (!matchTitle && !matchDesc && !matchSpeaker && !matchOrg) return false;
    }

    // Sector filter
    if (sectorFilter !== 'ALL') {
      const hasSector = t.targetAudience?.some(
        aud => aud.toLowerCase().includes(sectorFilter.toLowerCase()) || aud === 'All Sectors'
      );
      if (!hasSector) return false;
    }

    // Status filter
    if (statusFilter !== 'ALL') {
      if (statusFilter === 'live' && t.status !== 'live') return false;
      if (statusFilter === 'scheduled' && t.status === 'live') return false;
      if (statusFilter === 'completed' && !t.completed && !t.attended) return false;
    }

    return true;
  });

  // Enrolled list: sessions where SME has enrolled OR has attended/completed OR is listed in attendees
  const enrolledTrainings = allScheduledTrainings.filter(t => {
    const isExplicitlyEnrolled = t.enrolled;
    const isAttendee = t.attendees?.some(a => a.id === activeSme.id);
    const hasAttended = t.attended;
    return isExplicitlyEnrolled || isAttendee || hasAttended;
  });

  const liveTrainings = allScheduledTrainings.filter(t => t.status === 'live');
  const completedTrainings = enrolledTrainings.filter(t => t.completed || t.attended);
  const readinessBoostTotal = completedTrainings.length * 12;

  const handleAddToCalendar = (training: Training) => {
    const title = encodeURIComponent(training.title);
    const details = encodeURIComponent(
      `${training.description}\n\nDelivering Institution: ${training.speakerOrg || 'Bank Partner'}\nInstructor: ${training.speaker}\nMeeting Link: ${training.meetingLink}`
    );
    const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&details=${details}`;
    window.open(url, '_blank');
    showToast(`Added "${training.title}" to Google Calendar.`);
  };

  const handleToggleEnroll = (id: string, title: string, currentlyEnrolled: boolean) => {
    toggleTrainingEnrollment(id);
    showToast(currentlyEnrolled ? `Unenrolled from "${title}"` : `Successfully enrolled in "${title}"`);
  };

  const currentDisplayList =
    activeTab === 'all'
      ? allScheduledTrainings
      : activeTab === 'enrolled'
      ? enrolledTrainings
      : activeTab === 'live'
      ? liveTrainings
      : [];

  const tabsConfig = [
    {
      id: 'all' as TrainingTab,
      label: 'All sessions',
      icon: <Globe className="w-4 h-4" />,
      count: allScheduledTrainings.length,
      color: 'text-brand'
    },
    {
      id: 'enrolled' as TrainingTab,
      label: 'Enrolled',
      icon: <BookOpen className="w-4 h-4" />,
      count: enrolledTrainings.length,
      color: 'text-brand'
    },
    {
      id: 'live' as TrainingTab,
      label: 'Live Now',
      icon: <Radio className="w-4 h-4" />,
      count: liveTrainings.length,
      color: 'text-rose-600'
    },
    {
      id: 'certificates' as TrainingTab,
      label: 'Certificates',
      icon: <Award className="w-4 h-4" />,
      count: completedTrainings.length,
      color: 'text-amber-600'
    }
  ];

  const tabTitle: Record<TrainingTab, { title: string; hint: string }> = {
    all: { title: 'All masterclasses', hint: 'Workshops scheduled by banks and development partners — enroll in any of them.' },
    enrolled: { title: 'My learning track', hint: 'Sessions you enrolled in: open the waiting room or add them to your calendar.' },
    live: { title: 'Live classrooms', hint: 'Sessions running right now — join to talk with the instructor.' },
    certificates: { title: 'My certificates', hint: 'Completed sessions. Each certificate adds +12% to your readiness score.' },
  };

  const statusOf = (t: Training) => {
    const isLive = t.status === 'live';
    const isCompleted = !!(t.completed || t.attended);
    const isEnrolled = !!(t.enrolled || t.attendees?.some((a) => a.id === activeSme.id) || isCompleted);
    return { isLive, isCompleted, isEnrolled };
  };

  const statusBadge = (t: Training) => {
    const { isLive, isCompleted, isEnrolled } = statusOf(t);
    if (isLive) return <StatusBadge label="Live now" tone="danger" size="sm" icon={Radio} />;
    if (isCompleted) return <StatusBadge label="Completed" tone="success" size="sm" icon={CheckCircle2} />;
    if (isEnrolled) return <StatusBadge label="Enrolled" tone="info" size="sm" icon={Check} />;
    return <StatusBadge label="Scheduled" tone="neutral" size="sm" icon={Calendar} />;
  };

  return (
    <div className="space-y-5 pb-12">
      {/* Toast */}
      {toastMessage && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="fixed right-6 top-6 z-[90] flex items-center gap-2 border border-success bg-success px-4 py-3 text-sm font-semibold text-white shadow-modal"
        >
          <CheckCircle className="h-4 w-4" />
          {toastMessage}
        </motion.div>
      )}

      {/* ===== Title bar ===== */}
      <div className="cell-panel flex flex-col items-stretch !border-brand-strong sm:flex-row">
        <div className="flex flex-1 items-center gap-3 bg-brand-strong px-5 py-4 text-white">
          <BackToQuickActions />
          <GraduationCap className="h-6 w-6 shrink-0" />
          <div className="min-w-0">
            <h1 className="text-xl font-bold !text-white">Training & masterclasses</h1>
            <p className="text-sm text-white/80">Learn from partner banks. Each completed session adds +12% to your readiness score.</p>
          </div>
        </div>
        <div className="grid grid-cols-2 bg-brand-strong">
          <button
            type="button"
            onClick={() => setViewMode(viewMode === 'grid' ? 'table' : 'grid')}
            className="cell-btn cell-btn-dark border-l border-white/40"
          >
            {viewMode === 'grid' ? <><List /> Table view</> : <><LayoutGrid /> Card view</>}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('certificates')}
            className="cell-btn cell-btn-success border-l border-white/40"
          >
            <Award /> My certificates
          </button>
        </div>
      </div>

      {/* ===== Live strip ===== */}
      {showAttentionBanner && liveTrainings.length > 0 && (
        <div className="flex items-stretch border border-danger bg-danger-soft">
          <div className="flex flex-1 items-center gap-3 px-4 py-3 text-sm text-danger-ink">
            <span className="flex size-8 shrink-0 items-center justify-center bg-danger text-white">
              <Radio className="h-4 w-4 animate-pulse" />
            </span>
            <span className="min-w-0">
              <strong>Live now:</strong> “{liveTrainings[0].title}” by {liveTrainings[0].speakerOrg || 'a partner bank'}
            </span>
          </div>
          <button type="button" onClick={() => setAttendingTraining(liveTrainings[0])} className="cell-btn bg-danger text-white hover:bg-danger-hover">
            <PlayCircle /> Enter classroom
          </button>
          <button
            type="button"
            onClick={() => setShowAttentionBanner(false)}
            className="flex w-11 items-center justify-center border-l border-danger-line text-danger-ink hover:bg-white/60"
            aria-label="Dismiss"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* ===== Overview ===== */}
      <section className="cell-panel">
        <div className="cell-title"><h2>Overview</h2><small>Click a cell to open that list</small></div>
        <div className="cell-stats">
          <div className="cursor-pointer hover:bg-brand-soft" onClick={() => setActiveTab('all')}>
            <div className="stat-head"><Globe className="h-4 w-4" /> Available</div>
            <div className="stat-value">{allScheduledTrainings.length}</div>
            <div className="stat-hint">Sessions you can join</div>
          </div>
          <div className="cursor-pointer hover:bg-brand-soft" onClick={() => setActiveTab('live')}>
            <div className="stat-head"><Radio className="h-4 w-4" /> Live now</div>
            <div className={`stat-value ${liveTrainings.length > 0 ? 'text-danger' : ''}`}>{liveTrainings.length}</div>
            <div className="stat-hint">Running right now</div>
          </div>
          <div className="cursor-pointer hover:bg-brand-soft" onClick={() => setActiveTab('enrolled')}>
            <div className="stat-head"><BookOpen className="h-4 w-4" /> Enrolled</div>
            <div className="stat-value text-brand">{enrolledTrainings.length}</div>
            <div className="stat-hint">On your learning track</div>
          </div>
          <div className="cursor-pointer hover:bg-brand-soft" onClick={() => setActiveTab('certificates')}>
            <div className="stat-head"><ShieldCheck className="h-4 w-4" /> Readiness boost</div>
            <div className="stat-value text-success">+{readinessBoostTotal}%</div>
            <div className="stat-hint">{completedTrainings.length} certificate{completedTrainings.length === 1 ? '' : 's'} earned</div>
          </div>
        </div>
      </section>

      {/* ===== Sessions ===== */}
      <section className="cell-panel">
        <div className="no-scrollbar grid grid-flow-col overflow-x-auto border-b border-slate-400">
          {tabsConfig.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex min-h-12 items-center justify-center gap-2 whitespace-nowrap border-r border-slate-300 px-4 text-sm font-semibold transition last:border-r-0 ${
                  isActive ? 'bg-brand text-white' : 'bg-white text-slate-700 hover:bg-brand-soft hover:text-brand-strong'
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

        <div className="cell-toolbar">
          <select value={sectorFilter} onChange={(e) => setSectorFilter(e.target.value)} className="w-56 px-3" aria-label="Sector">
            <option value="ALL">All sectors</option>
            <option value="Retail">Retail & wholesale</option>
            <option value="Agriculture">Agriculture & agri-processing</option>
            <option value="Manufacturing">Manufacturing</option>
            <option value="Technology">Technology & digital</option>
            <option value="Logistics">Logistics & transport</option>
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-44 px-3" aria-label="Status">
            <option value="ALL">Any status</option>
            <option value="live">Live now</option>
            <option value="scheduled">Scheduled</option>
            <option value="completed">Completed</option>
          </select>
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search session, bank or speaker…"
              className="w-full pl-9 pr-9"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-ink"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        <div className="cell-title">
          <div>
            <h2>{tabTitle[activeTab].title}</h2>
            <p className="text-sm">{tabTitle[activeTab].hint}</p>
          </div>
        </div>

        {/* ---- Sessions list ---- */}
        {activeTab !== 'certificates' &&
          (currentDisplayList.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <GraduationCap className="mx-auto h-9 w-9 text-slate-300" />
              <h3 className="mt-2 font-semibold text-slate-700">
                {activeTab === 'enrolled'
                  ? 'You have not enrolled in any session yet'
                  : activeTab === 'live'
                  ? 'No session is live right now'
                  : 'No sessions match your filters'}
              </h3>
              <p className="mx-auto max-w-md text-sm text-slate-500">
                Sessions scheduled by partner banks are open to {activeSme.name}.
              </p>
              {activeTab !== 'all' && (
                <button type="button" onClick={() => setActiveTab('all')} className="mt-4 inline-flex cell-btn cell-btn-primary">
                  <Globe /> See all sessions
                </button>
              )}
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-1 gap-4 p-4 md:grid-cols-2 xl:grid-cols-3">
              {currentDisplayList.map((training) => {
                const { isLive, isCompleted, isEnrolled } = statusOf(training);
                return (
                  <div
                    key={training.id}
                    className={`flex flex-col border bg-white ${isLive ? 'border-danger border-t-4' : 'border-slate-400'}`}
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-slate-300 bg-surface px-3 py-2">
                      {statusBadge(training)}
                      <span className="flex min-w-0 items-center gap-1 text-xs font-semibold text-slate-600">
                        <Building2 className="h-3.5 w-3.5 shrink-0 text-brand" />
                        <span className="truncate">{training.speakerOrg || 'Partner bank'}</span>
                      </span>
                    </div>

                    <div className="flex-1 space-y-1.5 px-4 py-3">
                      <h3 className="line-clamp-2 font-bold leading-snug text-ink">{training.title}</h3>
                      <p className="line-clamp-2 text-sm leading-relaxed text-slate-600">
                        {stripFormattedText(training.description, 'Capacity building training session.')}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 border-t border-slate-300 text-sm">
                      <div className="border-r border-slate-300 px-3 py-2">
                        <div className="flex items-center gap-1 text-xs font-semibold text-slate-500"><Clock className="h-3.5 w-3.5" /> Date & time</div>
                        <div className="truncate font-mono font-semibold text-ink">{training.date} · {training.time}</div>
                      </div>
                      <div className="px-3 py-2">
                        <div className="flex items-center gap-1 text-xs font-semibold text-slate-500"><Users className="h-3.5 w-3.5" /> Instructor</div>
                        <div className="truncate font-semibold text-ink" title={training.speaker}>{training.speaker || '—'}</div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2 border-t border-slate-300 px-3 py-2 text-xs">
                      <span className="truncate text-slate-600" title={training.targetAudience?.join(', ')}>
                        <strong className="text-slate-700">For:</strong> {training.targetAudience?.length ? training.targetAudience.join(', ') : 'All SMEs'}
                      </span>
                      {training.hasCertificate && (
                        <span className="shrink-0 bg-success-soft px-1.5 py-0.5 font-bold text-success-ink">+12% readiness</span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 border-t border-slate-400">
                      {isLive ? (
                        <button type="button" onClick={() => setAttendingTraining(training)} className="cell-btn col-span-2 bg-danger text-white hover:bg-danger-hover">
                          <Radio className="animate-pulse" /> Enter live classroom
                        </button>
                      ) : isCompleted ? (
                        <>
                          <button type="button" onClick={() => setPreviewCertTraining(training)} className="cell-btn bg-success text-white hover:bg-success-hover">
                            <Award /> Certificate
                          </button>
                          <button type="button" onClick={() => setAttendingTraining(training)} className="cell-btn cell-btn-primary !shadow-none border-l border-slate-300">
                            <BookOpen /> Open session
                          </button>
                        </>
                      ) : isEnrolled ? (
                        <>
                          <button type="button" onClick={() => setAttendingTraining(training)} className="cell-btn cell-btn-primary">
                            <PlayCircle /> Waiting room
                          </button>
                          <button type="button" onClick={() => handleAddToCalendar(training)} className="cell-btn cell-btn-warning !shadow-none border-l border-slate-300">
                            <CalendarPlus /> Add to calendar
                          </button>
                        </>
                      ) : (
                        <>
                          <button type="button" onClick={() => handleToggleEnroll(training.id, training.title, false)} className="cell-btn cell-btn-primary">
                            <Sparkles /> Enroll
                          </button>
                          <button type="button" onClick={() => setAttendingTraining(training)} className="cell-btn cell-btn-primary !shadow-none border-l border-slate-300">
                            <ExternalLink /> Details
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="cell-table min-w-[1000px]">
                <thead>
                  <tr>
                    <th className="w-10 text-center">#</th>
                    <th>Session</th>
                    <th>Bank</th>
                    <th>Instructor</th>
                    <th>Date & time</th>
                    <th className="text-center">Boost</th>
                    <th>Status</th>
                    <th className="text-center">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {currentDisplayList.map((tr, idx) => {
                    const { isLive, isCompleted, isEnrolled } = statusOf(tr);
                    return (
                      <tr key={tr.id}>
                        <td className="text-center font-mono text-slate-500">{idx + 1}</td>
                        <td className="max-w-sm">
                          <div className="font-semibold">{tr.title}</div>
                          <div className="line-clamp-1 text-xs text-slate-500">{stripFormattedText(tr.description, 'Capacity building training session.')}</div>
                        </td>
                        <td className="whitespace-nowrap">
                          <span className="flex items-center gap-1"><Building2 className="h-3.5 w-3.5 text-brand" /> {tr.speakerOrg || 'Partner bank'}</span>
                        </td>
                        <td>{tr.speaker}</td>
                        <td className="whitespace-nowrap font-mono text-sm">{tr.date} {tr.time}</td>
                        <td className="text-center font-mono font-bold text-success">+12%</td>
                        <td>{statusBadge(tr)}</td>
                        <td className="text-center">
                          <div className="inline-flex">
                            {isLive ? (
                              <button type="button" onClick={() => setAttendingTraining(tr)} className="cell-btn cell-btn-sm bg-danger text-white hover:bg-danger-hover">
                                <Radio className="animate-pulse" /> Enter
                              </button>
                            ) : isCompleted ? (
                              <button type="button" onClick={() => setPreviewCertTraining(tr)} className="cell-btn cell-btn-sm bg-success text-white hover:bg-success-hover">
                                <Award /> Certificate
                              </button>
                            ) : isEnrolled ? (
                              <>
                                <button type="button" onClick={() => setAttendingTraining(tr)} className="cell-btn cell-btn-primary cell-btn-sm">
                                  <PlayCircle /> Join
                                </button>
                                <button type="button" onClick={() => handleAddToCalendar(tr)} className="cell-btn cell-btn-warning cell-btn-sm" title="Add to Google Calendar">
                                  <CalendarPlus />
                                </button>
                              </>
                            ) : (
                              <button type="button" onClick={() => handleToggleEnroll(tr.id, tr.title, false)} className="cell-btn cell-btn-primary cell-btn-sm">
                                <Sparkles /> Enroll
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ))}

        {/* ---- Certificates ---- */}
        {activeTab === 'certificates' &&
          (completedTrainings.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <Award className="mx-auto h-9 w-9 text-slate-300" />
              <h3 className="mt-2 font-semibold text-slate-700">No certificates yet</h3>
              <p className="mx-auto max-w-md text-sm text-slate-500">
                Attend and complete a session from a partner bank to earn a certificate and raise your readiness score.
              </p>
              <button type="button" onClick={() => setActiveTab('all')} className="mt-4 inline-flex cell-btn cell-btn-primary">
                <Globe /> See all sessions
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 p-4 md:grid-cols-2 xl:grid-cols-3">
              {completedTrainings.map((training) => (
                <div key={training.id} className="flex flex-col border border-slate-400 border-t-4 border-t-success bg-white">
                  <div className="flex items-center justify-between gap-2 border-b border-slate-300 bg-success-soft px-3 py-2">
                    <span className="flex items-center gap-1 text-xs font-bold text-success-ink"><Award className="h-3.5 w-3.5" /> Certificate</span>
                    <span className="text-xs font-bold text-success-ink">+12% readiness</span>
                  </div>
                  <div className="flex-1 px-4 py-3">
                    <h3 className="font-bold leading-snug text-ink">{training.title}</h3>
                    <p className="text-sm text-slate-600">Issued by <strong>{training.speakerOrg || 'Partner bank'}</strong></p>
                  </div>
                  <table className="w-full border-t border-slate-300 text-sm">
                    <tbody>
                      {[
                        ['Recipient', activeSme.name],
                        ['Instructor', training.speaker],
                        ['Completed', training.date],
                      ].map(([k, v]) => (
                        <tr key={k} className="border-b border-slate-200 last:border-b-0">
                          <td className="w-28 bg-surface px-3 py-1.5 text-xs font-semibold text-slate-500">{k}</td>
                          <td className="px-3 py-1.5 font-medium text-ink">{v}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <button type="button" onClick={() => setPreviewCertTraining(training)} className="cell-btn bg-success text-white hover:bg-success-hover border-t border-slate-400">
                    <Printer /> View & print
                  </button>
                </div>
              ))}
            </div>
          ))}
      </section>

      {/* Virtual training room */}
      {attendingTraining && (
        <VirtualTrainingAttendeeModal
          training={attendingTraining}
          onClose={() => setAttendingTraining(null)}
          onCompleted={() => {
            joinTraining(attendingTraining.id);
            setAttendingTraining(null);
            showToast(`Session completed! +12% readiness boost awarded.`);
          }}
        />
      )}

      {/* Certificate preview */}
      <AnimatePresence>
        {previewCertTraining && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-slate-950/70 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="w-full max-w-2xl border border-brand-strong bg-white shadow-modal"
            >
              <div className="flex items-stretch bg-brand-strong text-white">
                <div className="flex flex-1 items-center gap-2 px-5 py-3">
                  <Award className="h-5 w-5" />
                  <h2 className="font-bold !text-white">Certificate of completion</h2>
                </div>
                <button type="button" onClick={() => setPreviewCertTraining(null)} className="cell-btn cell-btn-danger border-l border-white/40" aria-label="Close">
                  <X /> Close
                </button>
              </div>

              <div className="p-6">
                <div className="space-y-5 border-4 border-double border-brand p-8 text-center">
                  <div className="flex items-center justify-center gap-2 text-brand-strong">
                    <GraduationCap className="h-7 w-7" />
                    <span className="font-heading text-xl font-bold uppercase tracking-tight">Elevata</span>
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-xs font-bold uppercase tracking-widest text-slate-700">Certificate of completion</h3>
                    <p className="text-sm text-slate-600">This certifies that</p>
                    <p className="text-2xl font-bold text-ink underline decoration-brand decoration-2">{activeSme.name}</p>
                    <p className="text-sm text-slate-600">{activeSme.sector} sector · RDB verified business</p>
                  </div>
                  <div className="mx-auto max-w-md space-y-1">
                    <p className="text-sm text-slate-600">has attended and completed the masterclass</p>
                    <p className="font-bold italic text-ink">“{previewCertTraining.title}”</p>
                    <p className="text-sm text-slate-600">delivered by {previewCertTraining.speakerOrg || 'a partner bank'}.</p>
                  </div>
                  <div className="grid grid-cols-3 border border-slate-300 text-sm">
                    <div className="border-r border-slate-300 px-3 py-2 text-left">
                      <div className="font-bold text-ink">{previewCertTraining.speaker}</div>
                      <div className="text-xs text-slate-500">Lead instructor</div>
                    </div>
                    <div className="flex flex-col items-center justify-center border-r border-slate-300 px-3 py-2">
                      <ShieldCheck className="h-6 w-6 text-brand" />
                      <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Accredited</div>
                    </div>
                    <div className="px-3 py-2 text-right">
                      <div className="font-mono font-bold text-ink">{previewCertTraining.date}</div>
                      <div className="text-xs text-slate-500">Date issued</div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 border-t border-slate-400">
                <button type="button" onClick={() => setPreviewCertTraining(null)} className="cell-btn cell-btn-dark !shadow-none">
                  Close
                </button>
                <button type="button" onClick={() => window.print()} className="cell-btn cell-btn-primary">
                  <Printer /> Print certificate
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
