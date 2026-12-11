'use client';

// Client boundary: the detail is hydrated from server-rendered data (initialData) and then kept in
// the TanStack Query cache, which LiveUpdates invalidates when this ticket changes elsewhere.
import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { useAddComment, useTicket, type TicketDetail } from '@/hooks/queries';
import { commentSchema } from '@/lib/schemas';
import { personName } from '@/lib/status';
import type { Role } from '@/lib/types';
import { FieldError, PriorityBadge, StatusBadge } from '@/components/ui';
import { StatusControl } from './StatusControl';

export function TicketDetailView({ id, initial, role }: { id: string; initial: TicketDetail; role: Role }) {
  const { data } = useTicket(id, initial);
  const addComment = useAddComment(id);
  const [body, setBody] = useState('');
  const [commentError, setCommentError] = useState<string | undefined>();
  const ticket = (data ?? initial).ticket;
  const comments = (data ?? initial).comments;
  const isStaff = role === 'admin' || role === 'agent';

  function submitComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = commentSchema.safeParse({ body });
    if (!parsed.success) {
      setCommentError(parsed.error.issues[0]?.message);
      return;
    }
    setCommentError(undefined);
    addComment.mutate(parsed.data.body, {
      onSuccess: () => { setBody(''); toast.success('Comment added'); },
      onError: (error) => setCommentError(error.message),
    });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <div>
          <Link href="/tickets" className="text-sm font-semibold text-brand-700 hover:underline dark:text-brand-300">← Back to tickets</Link>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              <span className="mr-2 font-mono text-slate-400">#{ticket.ticketNumber}</span>
              {ticket.title}
            </h1>
            <span data-testid="ticket-status"><StatusBadge status={ticket.status} /></span>
          </div>
        </div>
        <section className="card p-5" aria-label="Description">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Description</h2>
          <p className="mt-2 whitespace-pre-wrap text-slate-800 dark:text-slate-200">{ticket.description}</p>
        </section>

        <section className="card p-5" aria-labelledby="comments-heading">
          <h2 id="comments-heading" className="text-lg font-semibold text-slate-900 dark:text-white">Comments ({comments.length})</h2>
          <ol className="mt-4 space-y-4" data-testid="comments">
            {comments.length === 0 ? <li className="text-sm text-slate-500 dark:text-slate-400">No comments yet.</li> : null}
            {comments.map((comment) => {
              const authorRole = typeof comment.authorId === 'object' ? comment.authorId.role : undefined;
              return (
                <li key={comment._id} className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                  <p className="text-sm">
                    <span className="font-semibold text-slate-900 dark:text-white">{personName(comment.authorId)}</span>
                    {authorRole ? <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-xs capitalize text-slate-600 dark:bg-slate-800 dark:text-slate-300">{authorRole}</span> : null}
                    <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">{new Date(comment.createdAt).toLocaleString('en-GB')}</span>
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-300">{comment.body}</p>
                </li>
              );
            })}
          </ol>
          <form onSubmit={submitComment} noValidate className="mt-5 space-y-2">
            <label htmlFor="comment-body" className="label">Add a comment</label>
            <textarea
              id="comment-body" rows={3} className="input" value={body}
              onChange={(event) => { setBody(event.target.value); setCommentError(undefined); }}
              aria-invalid={Boolean(commentError)} aria-describedby={commentError ? 'comment-error' : undefined}
            />
            <FieldError id="comment-error" message={commentError} />
            <button type="submit" className="btn-primary" disabled={addComment.isPending}>
              {addComment.isPending ? 'Posting…' : 'Post comment'}
            </button>
          </form>
        </section>
      </div>

      <aside className="space-y-4">
        <div className="card space-y-4 p-5">
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <dt className="text-slate-500 dark:text-slate-400">Priority</dt>
            <dd><PriorityBadge priority={ticket.priority} /></dd>
            <dt className="text-slate-500 dark:text-slate-400">Customer</dt>
            <dd className="text-slate-900 dark:text-slate-100">{personName(ticket.createdById)}</dd>
            <dt className="text-slate-500 dark:text-slate-400">Assignee</dt>
            <dd className="text-slate-900 dark:text-slate-100">{personName(ticket.assigneeId)}</dd>
            <dt className="text-slate-500 dark:text-slate-400">Created</dt>
            <dd className="text-slate-900 dark:text-slate-100">{new Date(ticket.createdAt).toLocaleString('en-GB')}</dd>
            <dt className="text-slate-500 dark:text-slate-400">Updated</dt>
            <dd className="text-slate-900 dark:text-slate-100">{new Date(ticket.updatedAt).toLocaleString('en-GB')}</dd>
          </dl>
        </div>
        {isStaff ? (
          <div className="card p-5"><StatusControl ticketId={ticket._id} status={ticket.status} /></div>
        ) : (
          <p className="card p-5 text-sm text-slate-600 dark:text-slate-400">
            Our support team will update the status. You will see changes here instantly.
          </p>
        )}
      </aside>
    </div>
  );
}
