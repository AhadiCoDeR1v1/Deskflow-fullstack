import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { TicketDetailView } from '@/components/tickets/TicketDetailView';
import type { TicketDetail } from '@/hooks/queries';
import { requireSession, serverGet } from '@/lib/server/api';

export const metadata: Metadata = { title: 'Ticket' };

// Server-rendered per request (depends on the session). A missing ticket — or one from another
// tenant, or another customer's ticket — makes the API answer 404, which we turn into notFound().
export default async function TicketPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-f0-9]{24}$/i.test(id)) notFound();
  const session = await requireSession();
  const detail = await serverGet<TicketDetail>(`/tickets/${id}`);
  if (!detail) notFound();
  return <TicketDetailView id={id} initial={detail} role={session.role} />;
}
