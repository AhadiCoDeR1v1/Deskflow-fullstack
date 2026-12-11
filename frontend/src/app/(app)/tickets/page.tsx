import type { Metadata } from 'next';
import { TicketsView } from '@/components/tickets/TicketsView';
import { requireSession } from '@/lib/server/api';

export const metadata: Metadata = { title: 'Tickets' };

// Server Component shell that checks the session; the list itself is fetched on the client with
// TanStack Query so filters, search and pagination change without full page loads.
export default async function TicketsPage() {
  const session = await requireSession();
  return <TicketsView role={session.role} />;
}
