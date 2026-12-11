import type { Metadata } from 'next';
import Link from 'next/link';
import { EmptyState, PageHeader, PriorityBadge, StatCard, StatusBadge } from '@/components/ui';
import { requireSession, serverGet } from '@/lib/server/api';
import { STATUSES, STATUS_LABEL, personName } from '@/lib/status';
import type { Ticket, TicketStats } from '@/lib/types';

export const metadata: Metadata = { title: 'Dashboard' };

// Server-side rendering on every request: the numbers depend on the signed-in user's cookies and
// must be current, so the page is never cached. Live socket events trigger router.refresh().
export const dynamic = 'force-dynamic';

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const session = await requireSession();
  const [stats, recent, params] = await Promise.all([
    serverGet<TicketStats>('/stats'),
    serverGet<Ticket[]>('/tickets?page=1&limit=5'),
    searchParams,
  ]);
  const counts = stats?.counts ?? { open: 0, in_progress: 0, resolved: 0, closed: 0 };
  const tickets = recent ?? [];
  const scope = session.role === 'customer' ? 'your tickets' : `all tickets in ${session.tenant?.name ?? 'your company'}`;

  return (
    <div>
      {params.welcome ? (
        <p className="mb-6 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300">
          Welcome to DeskFlow! Your company has been created and you are its administrator.
        </p>
      ) : null}
      <PageHeader
        title={`Hello, ${session.name.split(' ')[0]}`}
        description={`Overview of ${scope}. Rendered on the server at ${new Date().toLocaleTimeString('en-GB')}.`}
        actions={<Link href="/tickets" className="btn-primary">{session.role === 'customer' ? 'New ticket' : 'Open ticket queue'}</Link>}
      />

      <section aria-label="Ticket counts by status" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {STATUSES.map((status) => (
          <StatCard key={status} label={STATUS_LABEL[status]} value={counts[status]} accent={status} />
        ))}
      </section>
      <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">Total: <strong>{stats?.total ?? 0}</strong> tickets</p>

      <section className="mt-10" aria-labelledby="recent-heading">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="recent-heading" className="text-lg font-semibold text-slate-900 dark:text-white">Five most recent tickets</h2>
          <Link href="/tickets" className="text-sm font-semibold text-brand-700 hover:underline dark:text-brand-300">View all</Link>
        </div>
        {tickets.length === 0 ? (
          <EmptyState title="No tickets yet">Create the first ticket from the Tickets page.</EmptyState>
        ) : (
          <ul className="card divide-y divide-slate-200 dark:divide-slate-800" data-testid="recent-tickets">
            {tickets.map((ticket) => (
              <li key={ticket._id}>
                <Link href={`/tickets/${ticket._id}`} className="flex flex-col gap-1 px-5 py-4 hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between dark:hover:bg-slate-800/50">
                  <span className="min-w-0">
                    <span className="mr-2 font-mono text-sm text-slate-400">#{ticket.ticketNumber}</span>
                    <span className="font-medium text-slate-900 dark:text-slate-100">{ticket.title}</span>
                    <span className="block text-xs text-slate-500 dark:text-slate-400">
                      by {personName(ticket.createdById)} · {new Date(ticket.createdAt).toLocaleString('en-GB')}
                    </span>
                  </span>
                  <span className="flex items-center gap-3">
                    <PriorityBadge priority={ticket.priority} />
                    <StatusBadge status={ticket.status} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
