'use client';

// Client boundary: filter state, debounced search, pagination and the TanStack Query cache.
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTickets, type TicketFilters } from '@/hooks/queries';
import { PRIORITIES, PRIORITY_LABEL, STATUSES, STATUS_LABEL, personName } from '@/lib/status';
import type { Role, TicketPriority, TicketStatus } from '@/lib/types';
import { EmptyState, FormAlert, Pagination, PriorityBadge, Skeleton, StatusBadge } from '@/components/ui';
import { NewTicketForm } from './NewTicketForm';

const PAGE_SIZE = 8;

export function TicketsView({ role }: { role: Role }) {
  const [status, setStatus] = useState<TicketStatus | ''>('');
  const [priority, setPriority] = useState<TicketPriority | ''>('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);

  // Debounce search so we do not send a request on every keystroke.
  useEffect(() => {
    const timer = setTimeout(() => { setSearch(searchInput.trim()); setPage(1); }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const filters: TicketFilters = { status, priority, search, page, limit: PAGE_SIZE };
  const { data, isLoading, isError, error, isFetching } = useTickets(filters);
  const tickets = data?.data ?? [];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{role === 'customer' ? 'My tickets' : 'Ticket queue'}</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {role === 'customer' ? 'Tickets you have raised with support.' : 'All tickets in your company. Updates arrive live.'}
          </p>
        </div>
        <button type="button" className="btn-primary" onClick={() => setShowForm((value) => !value)} aria-expanded={showForm}>
          {showForm ? 'Close form' : 'New ticket'}
        </button>
      </div>

      {showForm ? <NewTicketForm onDone={() => setShowForm(false)} /> : null}

      <div className="card grid gap-3 p-4 sm:grid-cols-4" role="search" aria-label="Filter tickets">
        <div className="sm:col-span-2">
          <label htmlFor="ticket-search" className="label">Search</label>
          <input id="ticket-search" type="search" className="input" placeholder="Search title or description" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} />
        </div>
        <div>
          <label htmlFor="filter-status" className="label">Status</label>
          <select id="filter-status" className="input" value={status} onChange={(event) => { setStatus(event.target.value as TicketStatus | ''); setPage(1); }}>
            <option value="">All statuses</option>
            {STATUSES.map((value) => <option key={value} value={value}>{STATUS_LABEL[value]}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="filter-priority" className="label">Priority</label>
          <select id="filter-priority" className="input" value={priority} onChange={(event) => { setPriority(event.target.value as TicketPriority | ''); setPage(1); }}>
            <option value="">All priorities</option>
            {PRIORITIES.map((value) => <option key={value} value={value}>{PRIORITY_LABEL[value]}</option>)}
          </select>
        </div>
      </div>

      {isError ? <FormAlert message={error instanceof Error ? error.message : 'Could not load tickets.'} /> : null}

      {isLoading ? (
        <div className="space-y-2" aria-busy="true" aria-label="Loading tickets">
          {Array.from({ length: 5 }).map((_, index) => <Skeleton key={index} className="h-16" />)}
        </div>
      ) : tickets.length === 0 ? (
        <EmptyState title="No tickets match these filters">Try a different status, priority or search text.</EmptyState>
      ) : (
        <div className={`card overflow-hidden ${isFetching ? 'opacity-80' : ''}`}>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-800" data-testid="ticket-table">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-900 dark:text-slate-400">
                <tr>
                  <th scope="col" className="px-4 py-3">#</th>
                  <th scope="col" className="px-4 py-3">Title</th>
                  <th scope="col" className="px-4 py-3">Priority</th>
                  <th scope="col" className="px-4 py-3">Status</th>
                  {role !== 'customer' ? <th scope="col" className="hidden px-4 py-3 md:table-cell">Customer</th> : null}
                  <th scope="col" className="hidden px-4 py-3 md:table-cell">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {tickets.map((ticket) => (
                  <tr key={ticket._id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-mono text-slate-400">{ticket.ticketNumber}</td>
                    <td className="px-4 py-3">
                      <Link href={`/tickets/${ticket._id}`} className="font-medium text-slate-900 hover:text-brand-700 hover:underline dark:text-slate-100 dark:hover:text-brand-300">
                        {ticket.title}
                      </Link>
                    </td>
                    <td className="px-4 py-3"><PriorityBadge priority={ticket.priority} /></td>
                    <td className="px-4 py-3"><StatusBadge status={ticket.status} /></td>
                    {role !== 'customer' ? <td className="hidden px-4 py-3 text-slate-600 md:table-cell dark:text-slate-400">{personName(ticket.createdById)}</td> : null}
                    <td className="hidden px-4 py-3 text-slate-500 md:table-cell dark:text-slate-400">{new Date(ticket.createdAt).toLocaleString('en-GB')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {data ? <Pagination page={data.pagination.page} pages={data.pagination.pages} total={data.pagination.total} onChange={setPage} /> : null}
    </div>
  );
}
