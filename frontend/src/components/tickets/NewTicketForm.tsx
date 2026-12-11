'use client';

// Client boundary: inline validation + pending state. Persisting is done by the createTicketAction
// Server Action; afterwards the TanStack Query list cache is invalidated so the new row appears.
import { useRef, useState, useTransition, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { createTicketAction } from '@/app/(app)/tickets/actions';
import { fieldErrors, ticketSchema, type TicketInput } from '@/lib/schemas';
import { PRIORITIES, PRIORITY_LABEL } from '@/lib/status';
import { FieldError, FormAlert } from '@/components/ui';

const EMPTY: TicketInput = { title: '', description: '', priority: 'medium' };

export function NewTicketForm({ onDone }: { onDone?: () => void }) {
  const queryClient = useQueryClient();
  const [values, setValues] = useState<TicketInput>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const titleRef = useRef<HTMLInputElement>(null);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError(null);
    const parsed = ticketSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      titleRef.current?.focus();
      return;
    }
    setErrors({});
    startTransition(async () => {
      const result = await createTicketAction(parsed.data);
      if (!result.ok) {
        setServerError(result.error);
        if (result.fieldErrors) setErrors(result.fieldErrors);
        return;
      }
      toast.success(`Ticket #${result.data?.ticketNumber} created`);
      setValues(EMPTY);
      await queryClient.invalidateQueries({ queryKey: ['tickets'] });
      onDone?.();
    });
  }

  return (
    <form onSubmit={onSubmit} noValidate className="card space-y-4 p-5" aria-label="New ticket">
      <h2 className="text-lg font-semibold text-slate-900 dark:text-white">New ticket</h2>
      <FormAlert message={serverError} />
      <div>
        <label htmlFor="ticket-title" className="label">Title</label>
        <input
          ref={titleRef} id="ticket-title" name="title" className="input" placeholder="Short summary of the problem"
          value={values.title}
          onChange={(event) => { setValues({ ...values, title: event.target.value }); setErrors({ ...errors, title: '' }); }}
          aria-invalid={Boolean(errors.title)} aria-describedby={errors.title ? 'ticket-title-error' : undefined}
        />
        <FieldError id="ticket-title-error" message={errors.title} />
      </div>
      <div>
        <label htmlFor="ticket-description" className="label">Description</label>
        <textarea
          id="ticket-description" name="description" rows={4} className="input" placeholder="What happened? What did you expect?"
          value={values.description}
          onChange={(event) => { setValues({ ...values, description: event.target.value }); setErrors({ ...errors, description: '' }); }}
          aria-invalid={Boolean(errors.description)} aria-describedby={errors.description ? 'ticket-description-error' : undefined}
        />
        <FieldError id="ticket-description-error" message={errors.description} />
      </div>
      <div className="max-w-xs">
        <label htmlFor="ticket-priority" className="label">Priority</label>
        <select
          id="ticket-priority" name="priority" className="input" value={values.priority}
          onChange={(event) => setValues({ ...values, priority: event.target.value as TicketInput['priority'] })}
        >
          {PRIORITIES.map((priority) => <option key={priority} value={priority}>{PRIORITY_LABEL[priority]}</option>)}
        </select>
      </div>
      <div className="flex gap-2">
        <button type="submit" className="btn-primary" disabled={pending}>{pending ? 'Creating…' : 'Create ticket'}</button>
        {onDone ? <button type="button" className="btn-ghost" onClick={onDone}>Cancel</button> : null}
      </div>
    </form>
  );
}
