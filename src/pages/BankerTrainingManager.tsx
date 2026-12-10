import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Video,
  Calendar,
  Clock,
  Users,
  Award,
  Plus,
  Search,
  CheckCircle2,
  Radio,
  UserCheck,
  Download,
  Edit,
  Trash2,
  BookOpen,
  Globe,
  Hand,
  X
} from 'lucide-react';
import { Training, useApp } from '../context/AppContext';
import ScheduleTrainingModal from '../assets/components/ScheduleTrainingModal';
import VirtualTrainingDeliveryModal from '../assets/components/VirtualTrainingDeliveryModal';
import { stripFormattedText } from '../assets/components/ui/FormattedText';
import { StatusBadge } from '../assets/components/ui';
import BackToQuickActions from '../assets/components/BackToQuickActions';

export default function BankerTrainingManager() {
  const {
    trainings,
    deleteTraining,
    startLiveTraining,
    admitAttendee,
    admitAllAttendees
  } = useApp();

  // State
  const [activeTab, setActiveTab] = useState<'all' | 'live' | 'scheduled' | 'completed'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sectorFilter, setSectorFilter] = useState('ALL');
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [editingTraining, setEditingTraining] = useState<Training | null>(null);
  const [deliveringTraining, setDeliveringTraining] = useState<Training | null>(null);
  const [rosterTraining, setRosterTraining] = useState<Training | null>(null);

  // Statistics calculation
  const totalTrainings = trainings.length;
  const liveTrainings = trainings.filter(t => t.status === 'live');
  const scheduledTrainings = trainings.filter(t => t.status !== 'live' && !t.completed);
  const completedTrainings = trainings.filter(t => t.completed || t.status === 'completed');

  const totalEnrolled = trainings.reduce((acc, t) => acc + (t.participantsCount || 0), 0);
  const totalWaiting = trainings.reduce(
    (acc, t) => acc + (t.attendees?.filter(a => a.status === 'waiting').length || 0),
    0
  );
  const totalCertificates = trainings.filter(t => t.completed).length * 18; // Simulated aggregate

  // Filtered trainings
  const filteredTrainings = trainings.filter(t => {
    // Status tab filter
    if (activeTab === 'live' && t.status !== 'live') return false;
    if (activeTab === 'scheduled' && (t.status === 'live' || t.completed)) return false;
    if (activeTab === 'completed' && !t.completed && t.status !== 'completed') return false;

    // Search query filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = t.title.toLowerCase().includes(q);
      const matchSpeaker = t.speaker?.toLowerCase().includes(q);
      const matchDesc = t.description?.toLowerCase().includes(q);
      if (!matchTitle && !matchSpeaker && !matchDesc) return false;
    }

    // Sector filter
    if (sectorFilter !== 'ALL') {
      const hasSector = t.targetAudience?.some(
        aud => aud.toLowerCase().includes(sectorFilter.toLowerCase()) || aud === 'All Sectors'
      );
      if (!hasSector) return false;
    }

    return true;
  });

  const handleExportAttendance = (training: Training) => {
    const attendees = training.attendees || [];
    const csvContent = [
      ['Attendee Name', 'Company', 'Sector', 'Status', 'Hand Raised', 'Joined At'],
      ...attendees.map(a => [
        a.name,
        a.company || a.businessName || 'N/A',
        a.sector || 'N/A',
        a.status,
        a.handRaised ? 'Yes' : 'No',
        a.joinedAt || 'N/A'
      ])
    ]
      .map(e => e.join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `${training.title.replace(/\s+/g, '_')}_Attendance.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const sectorOptions = [
    { value: 'Retail', label: 'Retail & wholesale' },
    { value: 'Agriculture', label: 'Agriculture & processing' },
    { value: 'Manufacturing', label: 'Manufacturing' },
    { value: 'Technology', label: 'Technology & ICT' },
    { value: 'Logistics', label: 'Logistics & transport' },
  ];

  const statusTabs = [
    { id: 'all' as const, label: 'All', count: totalTrainings },
    { id: 'live' as const, label: 'Live', count: liveTrainings.length },
    { id: 'scheduled' as const, label: 'Scheduled', count: scheduledTrainings.length },
    { id: 'completed' as const, label: 'Completed', count: completedTrainings.length },
  ];

  // Quick Actions deep link: /banker/trainings?action=schedule opens the schedule modal once.
  const [searchParams, setSearchParams] = useSearchParams();
  useEffect(() => {
    if (searchParams.get('action') !== 'schedule') return;
    setEditingTraining(null);
    setIsScheduleModalOpen(true);
    const next = new URLSearchParams(searchParams);
    next.delete('action');
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);

  const openSchedule = () => {
    setEditingTraining(null);
    setIsScheduleModalOpen(true);
  };

  const confirmDelete = (training: Training) => {
    if (window.confirm(`Delete "${training.title}"? This cannot be undone.`)) {
      deleteTraining(training.id);
    }
  };

  return (
    <div className="space-y-5 pb-12">
      {/* ===== Title bar ===== */}
      <div className="cell-panel flex flex-col items-stretch !border-brand-strong sm:flex-row">
        <div className="flex flex-1 items-center gap-3 bg-brand-strong px-5 py-4 text-white">
          <BackToQuickActions />
          <BookOpen className="h-6 w-6 shrink-0" />
          <div className="min-w-0">
            <h1 className="text-xl font-bold !text-white">Training manager</h1>
            <p className="text-sm text-white/80">Schedule masterclasses, run live sessions and manage attendees.</p>
          </div>
        </div>
        <div className="flex items-stretch bg-brand-strong">
          {liveTrainings.length > 0 && (
            <button
              type="button"
              onClick={() => setDeliveringTraining(liveTrainings[0])}
              className="cell-btn flex-1 border-l border-white/40 bg-danger text-white hover:bg-danger-hover"
            >
              <Radio className="animate-pulse" /> Enter live ({liveTrainings.length})
            </button>
          )}
          <button type="button" onClick={openSchedule} className="cell-btn cell-btn-success flex-1 border-l border-white/40">
            <Plus /> Schedule session
          </button>
        </div>
      </div>

      {/* ===== Overview ===== */}
      <section className="cell-panel">
        <div className="cell-title">
          <h2>Overview</h2>
          <small>{new Date().toLocaleDateString()}</small>
        </div>
        <div className="cell-stats lg:!grid-cols-5">
          <div>
            <div className="stat-head"><BookOpen className="h-4 w-4" /> Sessions</div>
            <div className="stat-value">{totalTrainings}</div>
            <div className="stat-hint">All masterclasses</div>
          </div>
          <div>
            <div className="stat-head"><Radio className="h-4 w-4" /> Live now</div>
            <div className={`stat-value ${liveTrainings.length > 0 ? 'text-danger' : ''}`}>{liveTrainings.length}</div>
            <div className="stat-hint">Running right now</div>
          </div>
          <div>
            <div className="stat-head"><Users className="h-4 w-4" /> Enrolled</div>
            <div className="stat-value text-brand">{totalEnrolled}</div>
            <div className="stat-hint">SMEs signed up</div>
          </div>
          <div>
            <div className="stat-head"><Clock className="h-4 w-4" /> Waiting</div>
            <div className={`stat-value ${totalWaiting > 0 ? 'text-warning' : ''}`}>{totalWaiting}</div>
            <div className="stat-hint">In waiting rooms</div>
          </div>
          <div>
            <div className="stat-head"><Award className="h-4 w-4" /> Certificates</div>
            <div className="stat-value text-success">{totalCertificates}</div>
            <div className="stat-hint">Issued after completion</div>
          </div>
        </div>
      </section>

      {/* ===== Sessions ===== */}
      <section className="cell-panel">
        <div className="cell-title">
          <h2>Sessions ({filteredTrainings.length})</h2>
          <small>Roster · launch · edit per row</small>
        </div>

        {/* Status tabs as cells */}
        <div className="grid grid-cols-2 border-b border-slate-400 sm:grid-cols-4">
          {statusTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex min-h-11 items-center justify-center gap-1.5 border-r border-slate-300 text-sm font-semibold transition last:border-r-0 ${
                  isActive ? 'bg-brand text-white' : 'bg-white text-slate-700 hover:bg-brand-soft hover:text-brand-strong'
                }`}
              >
                {tab.id === 'live' && <Radio className="h-3.5 w-3.5" />}
                {tab.label} ({tab.count})
              </button>
            );
          })}
        </div>

        <div className="cell-toolbar">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title, instructor or description…"
              className="w-full pl-9 pr-3"
            />
          </div>
          <select value={sectorFilter} onChange={(e) => setSectorFilter(e.target.value)} className="w-56 px-3">
            <option value="ALL">All sectors</option>
            {sectorOptions.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="cell-table min-w-[960px]">
            <thead>
              <tr>
                <th>Session</th>
                <th>When</th>
                <th>Instructor</th>
                <th>Audience</th>
                <th className="text-right">Enrolled</th>
                <th>Status</th>
                <th className="text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredTrainings.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-12 text-center">
                    <div className="text-slate-500">No sessions match these filters.</div>
                    <button type="button" onClick={openSchedule} className="mt-3 cell-btn cell-btn-primary cell-btn-sm">
                      <Plus /> Schedule session
                    </button>
                  </td>
                </tr>
              )}
              {filteredTrainings.map((training) => {
                const isLive = training.status === 'live';
                const isCompleted = training.completed || training.status === 'completed';
                const waitingCount = (training.attendees || []).filter((a) => a.status === 'waiting').length;
                return (
                  <tr key={training.id}>
                    <td className="max-w-[280px]">
                      <div className="font-semibold">{training.title}</div>
                      <div className="line-clamp-1 text-xs text-slate-500">
                        {stripFormattedText(training.description, 'Capacity building training session.')}
                      </div>
                    </td>
                    <td className="whitespace-nowrap">
                      <div className="font-mono text-sm">{training.date}</div>
                      <div className="text-xs text-slate-500">{training.time} · {training.durationMinutes || 60} min</div>
                    </td>
                    <td>{training.speaker}</td>
                    <td className="max-w-[180px]">
                      <div className="flex items-center gap-1 text-xs font-semibold text-brand">
                        <Globe className="h-3.5 w-3.5" /> Open to all SMEs
                      </div>
                      {training.targetAudience && training.targetAudience.length > 0 && (
                        <div className="truncate text-xs text-slate-500" title={training.targetAudience.join(', ')}>
                          {training.targetAudience.join(', ')}
                        </div>
                      )}
                    </td>
                    <td className="text-right">
                      <button
                        type="button"
                        onClick={() => setRosterTraining(training)}
                        className="font-mono font-semibold text-brand hover:underline"
                        title="Open roster"
                      >
                        {training.participantsCount || 0}
                      </button>
                      {waitingCount > 0 && <div className="text-xs font-semibold text-warning">{waitingCount} waiting</div>}
                    </td>
                    <td>
                      <div className="flex flex-wrap gap-1">
                        {isLive ? (
                          <StatusBadge label="Live" tone="danger" size="sm" icon={Radio} className="animate-pulse" />
                        ) : isCompleted ? (
                          <StatusBadge status="completed" size="sm" />
                        ) : (
                          <StatusBadge label="Scheduled" tone="brand" size="sm" icon={Calendar} />
                        )}
                        {training.hasCertificate && <StatusBadge label="Certificate" tone="success" size="sm" icon={Award} />}
                      </div>
                    </td>
                    <td className="text-center">
                      <div className="inline-flex">
                        {isLive ? (
                          <button
                            type="button"
                            onClick={() => setDeliveringTraining(training)}
                            className="cell-btn cell-btn-sm bg-danger text-white hover:bg-danger-hover"
                          >
                            <Radio /> Enter
                          </button>
                        ) : isCompleted ? (
                          <button type="button" onClick={() => handleExportAttendance(training)} className="cell-btn cell-btn-primary cell-btn-sm">
                            <Download /> CSV
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              startLiveTraining(training.id);
                              setDeliveringTraining({ ...training, status: 'live' });
                            }}
                            className="cell-btn cell-btn-primary cell-btn-sm"
                          >
                            <Video /> Launch
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setRosterTraining(training)}
                          className="cell-btn cell-btn-primary cell-btn-sm"
                          title="Roster & waiting room"
                        >
                          <UserCheck />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTraining(training);
                            setIsScheduleModalOpen(true);
                          }}
                          className="cell-btn cell-btn-warning cell-btn-sm"
                          title="Edit session"
                          aria-label="Edit session"
                        >
                          <Edit />
                        </button>
                        <button
                          type="button"
                          onClick={() => confirmDelete(training)}
                          className="cell-btn cell-btn-danger cell-btn-sm"
                          title="Delete session"
                          aria-label="Delete session"
                        >
                          <Trash2 />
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

      {/* Schedule / edit */}
      <ScheduleTrainingModal
        isOpen={isScheduleModalOpen}
        onClose={() => {
          setIsScheduleModalOpen(false);
          setEditingTraining(null);
        }}
        initialData={editingTraining}
      />

      {/* Live delivery studio */}
      {deliveringTraining && (
        <VirtualTrainingDeliveryModal
          training={deliveringTraining}
          onClose={() => setDeliveringTraining(null)}
          onComplete={() => setDeliveringTraining(null)}
        />
      )}

      {/* Roster */}
      {rosterTraining && (() => {
        const waiting = (rosterTraining.attendees || []).filter((a) => a.status === 'waiting');
        const all = rosterTraining.attendees || [];
        return (
          <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
            <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden border border-brand-strong bg-white shadow-modal">
              <div className="flex shrink-0 items-stretch justify-between bg-brand-strong text-white">
                <div className="min-w-0 px-5 py-3.5">
                  <h3 className="truncate text-lg font-bold !text-white">Participant roster</h3>
                  <p className="truncate text-sm text-white/80">{rosterTraining.title} · {all.length} registered</p>
                </div>
                <button type="button" onClick={() => setRosterTraining(null)} className="cell-btn cell-btn-danger border-l border-white/40" aria-label="Close">
                  <X /> Close
                </button>
              </div>

              <div className="flex-1 space-y-4 overflow-y-auto bg-surface p-5">
                {waiting.length > 0 && (
                  <section className="cell-panel">
                    <div className="cell-title !bg-warning">
                      <h2 className="flex items-center gap-1.5"><Clock className="h-4 w-4" /> Waiting room ({waiting.length})</h2>
                      <button type="button" onClick={() => admitAllAttendees(rosterTraining.id)} className="cell-btn cell-btn-success cell-btn-sm">
                        Admit all
                      </button>
                    </div>
                    <table className="cell-table">
                      <tbody>
                        {waiting.map((att) => (
                          <tr key={att.id}>
                            <td>
                              <div className="font-semibold">{att.name}</div>
                              <div className="text-xs text-slate-500">{att.businessName || att.company} · {att.sector}</div>
                            </td>
                            <td className="w-28 text-center">
                              <button type="button" onClick={() => admitAttendee(rosterTraining.id, att.id)} className="cell-btn cell-btn-primary cell-btn-sm">
                                Admit
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </section>
                )}

                <section className="cell-panel">
                  <div className="cell-title"><h2>Participants ({all.length})</h2></div>
                  <table className="cell-table">
                    <thead>
                      <tr>
                        <th>Participant</th>
                        <th>Business · sector</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {all.length === 0 && (
                        <tr>
                          <td colSpan={3} className="py-8 text-center text-slate-500">No participants enrolled yet.</td>
                        </tr>
                      )}
                      {all.map((att) => (
                        <tr key={att.id}>
                          <td>
                            <div className="flex items-center gap-2.5">
                              <span className="flex size-8 shrink-0 items-center justify-center bg-brand-soft text-sm font-bold text-brand-strong">
                                {att.name.charAt(0)}
                              </span>
                              <span className="font-semibold">{att.name}</span>
                            </div>
                          </td>
                          <td className="text-slate-600">{att.businessName || att.company} · {att.sector}</td>
                          <td>
                            <div className="flex flex-wrap gap-1">
                              {att.status === 'admitted' ? (
                                <StatusBadge label="Admitted" tone="success" size="sm" icon={null} />
                              ) : (
                                <StatusBadge label="Waiting" tone="warning" size="sm" icon={null} />
                              )}
                              {att.handRaised && <StatusBadge label="Hand raised" tone="brand" size="sm" icon={Hand} />}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>
              </div>

              <div className="grid shrink-0 grid-cols-2 border-t border-slate-400">
                <button type="button" onClick={() => handleExportAttendance(rosterTraining)} className="cell-btn cell-btn-warning !shadow-none border-r border-slate-300">
                  <Download /> Export attendance
                </button>
                <button type="button" onClick={() => setRosterTraining(null)} className="cell-btn cell-btn-primary">
                  Done
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
