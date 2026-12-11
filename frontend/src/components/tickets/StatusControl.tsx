'use client';

// Client boundary: optimistic UI. The new status is shown immediately; if the API answers 409
// (invalid transition) the hook restores the previous ticket and we show the error inline.
import { useState } from 'react';
import { toast } from 'sonner';
import { useUpdateTicketStatus } from '@/hooks/queries';
import { NEXT_STATUS, STATUSES, STATUS_LABEL } from '@/lib/status';
import type { TicketStatus } from '@/lib/types';

export function StatusControl({ ticketId, status }: { ticketId: string; status: TicketStatus }) {
  const mutation = useUpdateTicketStatus(ticketId);
  const [error, setError] = useState<string | null>(null);
  const suggested = NEXT_STATUS[status];

  function change(next: TicketStatus) {
    if (next === status) return;
    setError(null);
    mutation.mutate(next, {
      onSuccess: (ticket) => toast.success(`Status changed to ${STATUS_LABEL[ticket.status]}`),
      onError: (apiError) => {
        setError(`${apiError.message} The change was rolled back.`);
        toast.error(apiError.status === 409 ? 'Invalid status transition — rolled back' : apiError.message);
      },
    });
  }

  return (
    <div className="space-y-2" data-testid="status-control">
      <label htmlFor="status-select" className="label">Change status</label>
      <div className="flex flex-wrap items-center gap-2">
        <select
          id="status-select"
          className="input w-auto"
          value={status}
          disabled={mutation.isPending}
          onChange={(event) => change(event.target.value as TicketStatus)}
          aria-describedby={error ? 'status-error' : 'status-hint'}
        >
          {STATUSES.map((value) => <option key={value} value={value}>{STATUS_LABEL[value]}</option>)}
        </select>
        {suggested ? (
          <button type="button" className="btn-secondary" disabled={mutation.isPending} onClick={() => change(suggested)}>
            Move to {STATUS_LABEL[suggested]}
          </button>
        ) : null}
        {mutation.isPending ? <span className="text-xs text-slate-500" role="status">Saving…</span> : null}
      </div>
      {error ? (
        <p id="status-error" role="alert" className="field-error" data-testid="status-error">{error}</p>
      ) : (
        <p id="status-hint" className="text-xs text-slate-500 dark:text-slate-400">Workflow: Open → In progress → Resolved → Closed.</p>
      )}
    </div>
  );
}
