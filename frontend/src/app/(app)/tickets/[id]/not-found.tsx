import Link from 'next/link';

export default function TicketNotFound() {
  return (
    <div className="card mx-auto max-w-lg p-8 text-center" data-testid="ticket-not-found">
      <p className="text-5xl font-extrabold text-brand-600 dark:text-brand-400">404</p>
      <h1 className="mt-3 text-xl font-bold text-slate-900 dark:text-white">Ticket not found</h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
        It does not exist, or it belongs to another company or customer.
      </p>
      <Link href="/tickets" className="btn-primary mt-6">Back to tickets</Link>
    </div>
  );
}
