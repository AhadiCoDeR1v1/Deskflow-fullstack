'use client';

// Client boundary: a WebSocket (Socket.IO) connection only exists in the browser.
// When anyone in the same tenant creates or changes a ticket, the API emits an event to the
// tenant's staff room (and the ticket owner's room). We refresh the affected TanStack Query
// caches, so lists and detail pages update without a page reload.
import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { io, type Socket } from 'socket.io-client';
import { toast } from 'sonner';
import { SOCKET_URL } from '@/lib/config';
import type { Role, Ticket, TicketStatus } from '@/lib/types';
import { STATUS_LABEL } from '@/lib/status';

interface TicketEvent {
  ticketId: string;
  ticket?: Ticket;
}

export function LiveUpdates({ role, userId }: { role: Role; userId: string }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const pathname = usePathname();
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const socket: Socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      // Fetch a fresh short-lived token from our own server on every (re)connect; kept in memory only.
      auth: (callback) => {
        fetch('/api/socket-token', { cache: 'no-store' })
          .then((response) => (response.ok ? response.json() : { token: '' }))
          .then((body: { token?: string }) => callback({ token: body.token ?? '' }))
          .catch(() => callback({ token: '' }));
      },
    });

    const refreshViews = () => {
      void queryClient.invalidateQueries({ queryKey: ['tickets'] });
      if (window.location.pathname === '/dashboard') router.refresh();
    };

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));
    socket.on('ticket:created', (event: TicketEvent) => {
      refreshViews();
      const createdBy = event.ticket?.createdById;
      const mine = typeof createdBy === 'string' ? createdBy === userId : createdBy?._id === userId;
      if (role !== 'customer' && !mine && event.ticket) {
        toast.info(`New ticket #${event.ticket.ticketNumber}: ${event.ticket.title}`);
      }
    });
    socket.on('ticket:updated', (event: TicketEvent) => {
      refreshViews();
      void queryClient.invalidateQueries({ queryKey: ['ticket', event.ticketId] });
      if (event.ticket && window.location.pathname === `/tickets/${event.ticketId}`) {
        toast.message(`Ticket #${event.ticket.ticketNumber} is now ${STATUS_LABEL[event.ticket.status as TicketStatus]}`);
      }
    });
    socket.on('comment:added', (event: TicketEvent) => {
      void queryClient.invalidateQueries({ queryKey: ['ticket', event.ticketId] });
    });

    return () => {
      socket.disconnect();
    };
  }, [queryClient, router, role, userId]);

  return (
    <span
      className="hidden items-center gap-1.5 text-xs text-slate-500 sm:inline-flex dark:text-slate-400"
      title={connected ? 'Live updates connected' : 'Live updates offline'}
      data-testid="live-status"
      data-connected={connected}
      data-path={pathname}
    >
      <span aria-hidden="true" className={`h-2 w-2 rounded-full ${connected ? 'bg-emerald-500' : 'bg-slate-400'}`} />
      {connected ? 'Live' : 'Offline'}
    </span>
  );
}
