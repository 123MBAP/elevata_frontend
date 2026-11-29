import React, { useState, useEffect } from 'react';
import { X, GraduationCap, Check } from 'lucide-react';
import { Button } from './ui/button';
import { Training, useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';

export interface ScheduleTrainingModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialData?: Partial<Training> | null;
  onSuccess?: (title: string) => void;
}

export default function ScheduleTrainingModal({
  isOpen,
  onClose,
  initialData,
  onSuccess
}: ScheduleTrainingModalProps) {
  const { user } = useAuth();
  const { createTraining, updateTraining } = useApp();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [speaker, setSpeaker] = useState('');
  const [speakerOrg, setSpeakerOrg] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [meetingLink, setMeetingLink] = useState('');
  const [targetAudience, setTargetAudience] = useState<string[]>(['All Sectors']);

  useEffect(() => {
    if (isOpen) {
      setTitle(initialData?.title || '');
      setDescription(initialData?.description || '');
      setSpeaker(
        initialData?.speaker ||
        user?.financialInstitution?.representativeName ||
        user?.business?.ownerName ||
        'Chief Credit Officer'
      );
      setSpeakerOrg(
        initialData?.speakerOrg ||
        user?.financialInstitution?.institutionName ||
        user?.business?.businessName ||
        'BPR Bank Rwanda'
      );
      setDate(initialData?.date || new Date().toISOString().split('T')[0]);
      setTime(initialData?.time || '10:00 AM - 12:30 PM');
      setMeetingLink(initialData?.meetingLink || 'https://meet.elevata.rw/live-capacity');
      setTargetAudience(
        initialData?.targetAudience && initialData.targetAudience.length > 0
          ? initialData.targetAudience
          : ['All Sectors']
      );
    }
  }, [isOpen, initialData, user]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !speaker.trim() || !date.trim()) return;

    if (initialData && initialData.id) {
      updateTraining(initialData.id, {
        title,
        description,
        date,
        time,
        speaker,
        speakerOrg,
        meetingLink,
        targetAudience
      });
    } else {
      createTraining({
        title,
        description,
        date,
        time,
        speaker,
        speakerOrg,
        meetingLink,
        targetAudience,
        opportunityId: initialData?.opportunityId,
        opportunityTitle: initialData?.opportunityTitle,
        durationMinutes: initialData?.durationMinutes || 60,
        status: 'scheduled'
      });
    }

    if (onSuccess) {
      onSuccess(title);
    }
    onClose();
  };

  const isEditing = Boolean(initialData && initialData.id);

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-slate-900/60 p-4 backdrop-blur-sm">
      <form
        onSubmit={handleSubmit}
        className="my-8 flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-modal"
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-line px-6 py-5">
          <div className="flex min-w-0 items-center gap-3.5">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
              <GraduationCap className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h3 className="truncate text-lg font-semibold text-ink">
                {isEditing ? 'Edit training session' : 'Schedule a training session'}
              </h3>
              <p className="truncate text-sm text-slate-500">
                {initialData?.opportunityTitle
                  ? `Linked to ${initialData.opportunityTitle}`
                  : 'Help SMEs close the gaps that stop them qualifying'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-surface hover:text-ink"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto bg-surface px-6 py-6">
          <div className="ebm-form" data-title="Session">
            <div>
              <label className="accounting-label">
                Title <span className="text-danger">*</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Preparing tax clearance & financials"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="accounting-label">
                Speaker / host <span className="text-danger">*</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Dr. Agnes Kalibata"
                value={speaker}
                onChange={(e) => setSpeaker(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="accounting-label">Organisation</label>
              <input
                type="text"
                placeholder="e.g. BPR Bank Rwanda"
                value={speakerOrg}
                onChange={(e) => setSpeakerOrg(e.target.value)}
              />
            </div>
          </div>

          <div className="ebm-form" data-title="When & where">
            <div>
              <label className="accounting-label">
                Date <span className="text-danger">*</span>
              </label>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
            </div>
            <div>
              <label className="accounting-label">
                Time <span className="text-danger">*</span>
              </label>
              <input
                type="text"
                placeholder="10:00 AM - 12:30 PM"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="accounting-label">
                Meeting link <span className="text-danger">*</span>
              </label>
              <input
                type="text"
                value={meetingLink}
                onChange={(e) => setMeetingLink(e.target.value)}
                className="font-mono"
                required
              />
            </div>
          </div>

          <div className="ebm-form" data-title="About">
            <label className="accounting-label">
              Description <span className="text-danger">*</span>
            </label>
            <textarea
              placeholder="What will SMEs learn, and who should attend?"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex shrink-0 items-center justify-end gap-2 border-t border-line bg-white px-6 py-4">
          <Button variant="secondary" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" leftIcon={<Check />}>
            {isEditing ? 'Save changes' : 'Schedule session'}
          </Button>
        </div>
      </form>
    </div>
  );
}
