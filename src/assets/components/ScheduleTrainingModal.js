import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState, useEffect } from 'react';
import { X, GraduationCap, Check } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
export default function ScheduleTrainingModal({ isOpen, onClose, initialData, onSuccess }) {
    const { user } = useAuth();
    const { createTraining, updateTraining } = useApp();
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [speaker, setSpeaker] = useState('');
    const [speakerOrg, setSpeakerOrg] = useState('');
    const [date, setDate] = useState('');
    const [time, setTime] = useState('');
    const [meetingLink, setMeetingLink] = useState('');
    const [targetAudience, setTargetAudience] = useState(['All Sectors']);
    useEffect(() => {
        if (isOpen) {
            setTitle(initialData?.title || '');
            setDescription(initialData?.description || '');
            setSpeaker(initialData?.speaker ||
                user?.financialInstitution?.representativeName ||
                user?.business?.ownerName ||
                'Chief Credit Officer');
            setSpeakerOrg(initialData?.speakerOrg ||
                user?.financialInstitution?.institutionName ||
                user?.business?.businessName ||
                'BPR Bank Rwanda');
            setDate(initialData?.date || new Date().toISOString().split('T')[0]);
            setTime(initialData?.time || '10:00 AM - 12:30 PM');
            setMeetingLink(initialData?.meetingLink || 'https://meet.elevata.rw/live-capacity');
            setTargetAudience(initialData?.targetAudience && initialData.targetAudience.length > 0
                ? initialData.targetAudience
                : ['All Sectors']);
        }
    }, [isOpen, initialData, user]);
    if (!isOpen)
        return null;
    const handleSubmit = (e) => {
        e.preventDefault();
        if (!title.trim() || !speaker.trim() || !date.trim())
            return;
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
        }
        else {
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
    return (_jsx("div", { className: "fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-slate-900/60 p-4 backdrop-blur-sm", children: _jsxs("form", { onSubmit: handleSubmit, className: "square-cells my-8 flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden border border-brand-strong bg-white shadow-modal", children: [_jsxs("div", { className: "cell-title shrink-0", children: [_jsxs("div", { className: "flex min-w-0 items-center gap-2.5", children: [_jsx(GraduationCap, { className: "h-5 w-5 shrink-0" }), _jsxs("div", { className: "min-w-0", children: [_jsx("h3", { className: "truncate", children: isEditing ? 'Edit training session' : 'Schedule a training session' }), _jsx("p", { className: "truncate", children: initialData?.opportunityTitle
                                                ? `Linked to ${initialData.opportunityTitle}`
                                                : 'Help SMEs close the gaps that stop them qualifying' })] })] }), _jsx("button", { type: "button", onClick: onClose, className: "cell-btn cell-btn-light cell-btn-sm", "aria-label": "Close", children: _jsx(X, {}) })] }), _jsxs("div", { className: "flex-1 space-y-4 overflow-y-auto bg-surface p-4", children: [_jsxs("div", { className: "ebm-form", "data-title": "Session", children: [_jsxs("div", { children: [_jsxs("label", { className: "accounting-label", children: ["Title ", _jsx("span", { className: "text-danger", children: "*" })] }), _jsx("input", { type: "text", placeholder: "e.g. Preparing tax clearance & financials", value: title, onChange: (e) => setTitle(e.target.value), required: true })] }), _jsxs("div", { children: [_jsxs("label", { className: "accounting-label", children: ["Speaker / host ", _jsx("span", { className: "text-danger", children: "*" })] }), _jsx("input", { type: "text", placeholder: "e.g. Dr. Agnes Kalibata", value: speaker, onChange: (e) => setSpeaker(e.target.value), required: true })] }), _jsxs("div", { children: [_jsx("label", { className: "accounting-label", children: "Organisation" }), _jsx("input", { type: "text", placeholder: "e.g. BPR Bank Rwanda", value: speakerOrg, onChange: (e) => setSpeakerOrg(e.target.value) })] })] }), _jsxs("div", { className: "ebm-form", "data-title": "When & where", children: [_jsxs("div", { children: [_jsxs("label", { className: "accounting-label", children: ["Date ", _jsx("span", { className: "text-danger", children: "*" })] }), _jsx("input", { type: "date", value: date, onChange: (e) => setDate(e.target.value), required: true })] }), _jsxs("div", { children: [_jsxs("label", { className: "accounting-label", children: ["Time ", _jsx("span", { className: "text-danger", children: "*" })] }), _jsx("input", { type: "text", placeholder: "10:00 AM - 12:30 PM", value: time, onChange: (e) => setTime(e.target.value), required: true })] }), _jsxs("div", { children: [_jsxs("label", { className: "accounting-label", children: ["Meeting link ", _jsx("span", { className: "text-danger", children: "*" })] }), _jsx("input", { type: "text", value: meetingLink, onChange: (e) => setMeetingLink(e.target.value), className: "font-mono", required: true })] })] }), _jsxs("div", { className: "ebm-form", "data-title": "About", children: [_jsxs("label", { className: "accounting-label", children: ["Description ", _jsx("span", { className: "text-danger", children: "*" })] }), _jsx("textarea", { placeholder: "What will SMEs learn, and who should attend?", rows: 3, value: description, onChange: (e) => setDescription(e.target.value), required: true })] })] }), _jsxs("div", { className: "flex shrink-0 justify-end border-t border-slate-400 bg-white", children: [_jsx("button", { type: "button", onClick: onClose, className: "cell-btn cell-btn-white border-l border-slate-300", children: "Cancel" }), _jsxs("button", { type: "submit", className: "cell-btn cell-btn-success", children: [_jsx(Check, {}), " ", isEditing ? 'Save changes' : 'Schedule session'] })] })] }) }));
}
