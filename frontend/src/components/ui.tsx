// Small reusable, purely presentational components. They have no "use client" directive, so they
// render on the server unless a client component imports them.
import type { ReactNode } from 'react';
import { PRIORITY_LABEL, STATUS_LABEL } from '@/lib/status';
import type { TicketPriority, TicketStatus } from '@/lib/types';

const statusStyles: Record<TicketStatus, string> = {
  open: 'bg-sky-100 text-sky-800 ring-sky-600/20 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-400/30',
  in_progress: 'bg-amber-100 text-amber-800 ring-amber-600/20 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/30',
  resolved: 'bg-emerald-100 text-emerald-800 ring-emerald-600/20 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/30',
  closed: 'bg-slate-200 text-slate-700 ring-slate-500/20 dark:bg-slate-500/20 dark:text-slate-300 dark:ring-slate-400/30',
};

const priorityStyles: Record<TicketPriority, string> = {
  low: 'text-slate-600 dark:text-slate-400',
  medium: 'text-brand-700 dark:text-brand-300',
  high: 'text-red-700 dark:text-red-400',
};

export function StatusBadge({ status }: { status: TicketStatus }) {
  return (
    <span
      data-status={status}
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${statusStyles[status]}`}
    >
      {STATUS_LABEL[status]}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: TicketPriority }) {
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-semibold ${priorityStyles[priority]}`}>
      <span aria-hidden="true">●</span>
      {PRIORITY_LABEL[priority]}
    </span>
  );
}

export function StatCard({ label, value, hint, accent }: { label: string; value: number; hint?: string; accent?: TicketStatus }) {
  return (
    <div className="card p-5" data-testid={`stat-${accent ?? label.toLowerCase()}`}>
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p>
        {accent ? <StatusBadge status={accent} /> : null}
      </div>
      <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">{value}</p>
      {hint ? <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{hint}</p> : null}
    </div>
  );
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-md bg-slate-200 dark:bg-slate-800 ${className}`} />;
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{title}</h1>
        {description ? <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-2 p-10 text-center">
      <p className="text-base font-semibold text-slate-800 dark:text-slate-100">{title}</p>
      {children ? <div className="text-sm text-slate-600 dark:text-slate-400">{children}</div> : null}
    </div>
  );
}

export function Pagination({ page, pages, total, onChange }: { page: number; pages: number; total: number; onChange: (page: number) => void }) {
  const last = Math.max(1, pages);
  return (
    <nav className="flex items-center justify-between gap-3 text-sm" aria-label="Pagination">
      <p className="text-slate-600 dark:text-slate-400">
        Page <strong>{page}</strong> of <strong>{last}</strong> · {total} ticket{total === 1 ? '' : 's'}
      </p>
      <div className="flex gap-2">
        <button type="button" className="btn-secondary px-3 py-1.5" onClick={() => onChange(page - 1)} disabled={page <= 1}>
          Previous
        </button>
        <button type="button" className="btn-secondary px-3 py-1.5" onClick={() => onChange(page + 1)} disabled={page >= last}>
          Next
        </button>
      </div>
    </nav>
  );
}

export function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="field-error">
      {message}
    </p>
  );
}

export function FormAlert({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <div role="alert" data-testid="form-error" className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-300">
      {message}
    </div>
  );
}

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2 font-bold tracking-tight text-slate-900 dark:text-white">
      <span aria-hidden="true" className="grid h-7 w-7 place-items-center rounded-lg bg-brand-600 text-sm text-white dark:bg-brand-500 dark:text-slate-950">
        D
      </span>
      DeskFlow
    </span>
  );
}
