/**
 * Client projects (contracts) and milestones — API client.
 *
 * A project holds the total amount agreed with the client, the client's details and
 * start / expected end dates. It is never rewritten as work goes on: progress is
 * added as milestones, and every payment received (advance, installment, final)
 * is recorded against it until it is fully paid and completed.
 * Payment status is worked out from the amounts, never typed.
 */
import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from './api';

export type ProjectStatus = 'Active' | 'On Hold' | 'Completed' | 'Cancelled';
export type MilestoneStatus = 'Planned' | 'In Progress' | 'Completed';
export type PaymentStatus = 'Fully paid' | 'Partially paid' | 'Not paid' | 'Not applicable';
export type PaymentKind = 'Advance' | 'Installment' | 'Final payment';

/** Link from a purchase or expense to an open project (and optionally one of its milestones). */
export interface ProjectLink {
  projectId: string;
  milestoneId?: string;
}

export interface ProjectMilestone {
  id: string;
  projectId: string;
  title: string;
  description: string | null;
  amount: number | null;
  dueDate: string | null;
  status: MilestoneStatus;
  completedAt: string | null;
  recordedAt: string;
  received: number;
  costs: number;
  balance: number;
  paymentStatus: PaymentStatus;
}

export interface ProjectPayment {
  id: string;
  amount: number;
  paymentMethod: string | null;
  occurredAt: string;
  milestoneId: string | null;
  kind: PaymentKind;
  reference: string | null;
  notes: string | null;
}

export interface ProjectCost {
  id: string;
  source: 'purchase' | 'expense';
  label: string;
  amount: number;
  date: string;
  milestoneId: string | null;
}

export interface Project {
  id: string;
  name: string;
  clientName: string;
  clientPhone: string | null;
  clientEmail: string | null;
  clientTin: string | null;
  clientAddress: string | null;
  contractValue: number;
  startDate: string;
  expectedEndDate: string | null;
  completedAt: string | null;
  status: ProjectStatus;
  notes: string | null;
  createdAt: string;
  milestones: ProjectMilestone[];
  payments: ProjectPayment[];
  costs: ProjectCost[];
  received: number;
  balance: number;
  paidPercent: number | null;
  paymentStatus: PaymentStatus;
  materialCosts: number;
  otherCosts: number;
  totalCosts: number;
  profit: number;
  milestonesDone: number;
  milestonesTotal: number;
  isOpen: boolean;
}

export interface NewProjectInput {
  name: string;
  clientName: string;
  clientPhone?: string;
  clientEmail?: string;
  clientTin?: string;
  clientAddress?: string;
  contractValue: number;
  startDate: string;
  expectedEndDate?: string;
  notes?: string;
  advance?: { amount: number; paymentMethod: string; date?: string; reference?: string };
  milestones?: { title: string; amount?: number; dueDate?: string }[];
}

export interface MilestoneInput {
  title?: string;
  description?: string;
  amount?: number | null;
  dueDate?: string | null;
  status?: MilestoneStatus;
}

export interface PaymentInput {
  amount: number;
  paymentMethod: string;
  date?: string;
  kind: PaymentKind;
  milestoneId?: string;
  reference?: string;
  notes?: string;
}

const json = (body: unknown): RequestInit => ({ body: JSON.stringify(body) });

export const projectsApi = {
  list: async (): Promise<Project[]> => (await apiRequest('/projects')).data?.projects || [],
  create: async (input: NewProjectInput): Promise<Project> =>
    (await apiRequest('/projects', { method: 'POST', ...json(input) })).data.project,
  update: async (id: string, input: Partial<NewProjectInput> & { status?: ProjectStatus }): Promise<Project> =>
    (await apiRequest(`/projects/${id}`, { method: 'PATCH', ...json(input) })).data.project,
  remove: async (id: string): Promise<void> => {
    await apiRequest(`/projects/${id}`, { method: 'DELETE' });
  },
  addMilestone: async (id: string, input: MilestoneInput): Promise<Project> =>
    (await apiRequest(`/projects/${id}/milestones`, { method: 'POST', ...json(input) })).data.project,
  updateMilestone: async (id: string, milestoneId: string, input: MilestoneInput): Promise<Project> =>
    (await apiRequest(`/projects/${id}/milestones/${milestoneId}`, { method: 'PATCH', ...json(input) })).data.project,
  removeMilestone: async (id: string, milestoneId: string): Promise<Project> =>
    (await apiRequest(`/projects/${id}/milestones/${milestoneId}`, { method: 'DELETE' })).data.project,
  recordPayment: async (id: string, input: PaymentInput): Promise<Project> =>
    (await apiRequest(`/projects/${id}/payments`, { method: 'POST', ...json(input) })).data.project
};

/** Loads the business's projects; `open` are the ones new purchases / expenses can be linked to. */
export const useProjects = (enabled = true) => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    try {
      setProjects(await projectsApi.list());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load projects.');
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    reload();
  }, [reload]);

  /** Replace one project in the list after an update. */
  const upsert = useCallback((project: Project) => {
    setProjects((list) => {
      const exists = list.some((p) => p.id === project.id);
      return exists ? list.map((p) => (p.id === project.id ? project : p)) : [project, ...list];
    });
  }, []);

  const drop = useCallback((id: string) => setProjects((list) => list.filter((p) => p.id !== id)), []);

  return { projects, open: projects.filter((p) => p.isOpen), loading, error, reload, upsert, drop };
};

export const PAYMENT_STATUS_STYLE: Record<PaymentStatus, string> = {
  'Fully paid': 'bg-emerald-50 text-emerald-800 border-emerald-200',
  'Partially paid': 'bg-amber-50 text-amber-800 border-amber-200',
  'Not paid': 'bg-rose-50 text-rose-800 border-rose-200',
  'Not applicable': 'bg-slate-50 text-slate-600 border-slate-200'
};
