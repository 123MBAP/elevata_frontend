import type { Project, ProjectLink } from '../../lib/projectsApi';
import { formatRWF } from '../../lib/mockData';

interface ProjectLinkPickerProps {
  /** Open (not completed / cancelled) projects only. */
  projects: Project[];
  value: ProjectLink | null;
  onChange: (link: ProjectLink | null) => void;
  /** e.g. "these materials" / "this expense" */
  subject: string;
}

/**
 * "Link to a project" tick box for purchases and expenses. Only unfinished projects are
 * offered; the milestone is optional. Renders nothing when there is no open project.
 */
export default function ProjectLinkPicker({ projects, value, onChange, subject }: ProjectLinkPickerProps) {
  if (projects.length === 0) return null;
  const project = value ? projects.find((p) => p.id === value.projectId) : undefined;
  const openMilestones = project ? project.milestones.filter((m) => m.status !== 'Completed') : [];

  return (
    <div className="mt-2 border border-line bg-surface px-3 py-2.5">
      <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-ink">
        <input
          type="checkbox"
          checked={Boolean(value)}
          onChange={(e) => onChange(e.target.checked ? { projectId: projects[0].id } : null)}
        />
        Link {subject} to a project
      </label>
      {value && (
        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div>
            <label className="accounting-label">Project</label>
            <select
              value={value.projectId}
              onChange={(e) => onChange({ projectId: e.target.value })}
              className="accounting-select w-full"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — {p.clientName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="accounting-label">Milestone (optional)</label>
            <select
              value={value.milestoneId || ''}
              onChange={(e) => onChange({ projectId: value.projectId, milestoneId: e.target.value || undefined })}
              className="accounting-select w-full"
              disabled={openMilestones.length === 0}
            >
              <option value="">{openMilestones.length ? '— Whole project —' : 'No open milestones'}</option>
              {openMilestones.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                  {m.amount ? ` (${formatRWF(m.amount)})` : ''}
                </option>
              ))}
            </select>
          </div>
          {project && (
            <p className="text-xs text-slate-500 sm:col-span-2">
              Counted as a cost of &ldquo;{project.name}&rdquo;. Costs so far {formatRWF(project.totalCosts)}; received from the client {formatRWF(project.received)}.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
