'use client';

// Error boundaries must be client components: they receive reset() to retry rendering.
import { useEffect } from 'react';
import Link from 'next/link';

export default function TicketError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div role="alert" className="card mx-auto max-w-lg p-8 text-center">
      <h1 className="text-xl font-bold text-slate-900 dark:text-white">This ticket could not be loaded</h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{error.message || 'Something went wrong.'}</p>
      <div className="mt-6 flex justify-center gap-2">
        <button type="button" className="btn-primary" onClick={() => reset()}>Try again</button>
        <Link href="/tickets" className="btn-secondary">Back to tickets</Link>
      </div>
    </div>
  );
}
