import Link from 'next/link';

export function Forbidden({ role }: { role?: string }) {
  return (
    <div className="mx-auto max-w-lg py-16 text-center" data-testid="forbidden">
      <p className="text-6xl font-extrabold text-brand-600 dark:text-brand-400">403</p>
      <h1 className="mt-4 text-2xl font-bold text-slate-900 dark:text-white">You don&apos;t have access to this page</h1>
      <p className="mt-2 text-slate-600 dark:text-slate-400">
        This area is for company administrators only{role ? ` — you are signed in as ${role}` : ''}.
      </p>
      <Link href="/dashboard" className="btn-primary mt-6">Back to dashboard</Link>
    </div>
  );
}
