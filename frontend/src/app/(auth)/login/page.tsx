import type { Metadata } from 'next';
import { Suspense } from 'react';
import { LoginForm } from '@/components/auth/LoginForm';
import { Skeleton } from '@/components/ui';

export const metadata: Metadata = { title: 'Sign in' };

// Static shell (prerendered); the form inside is a client component. Suspense is required because
// the form reads ?next= with useSearchParams, which only exists in the browser for a static page.
export default function LoginPage() {
  return (
    <div className="card p-6 sm:p-8">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Sign in to DeskFlow</h1>
      <p className="mt-1 mb-6 text-sm text-slate-600 dark:text-slate-400">Use your company slug, email and password.</p>
      <Suspense fallback={<Skeleton className="h-72 w-full" />}>
        <LoginForm />
      </Suspense>
      <details className="mt-6 text-xs text-slate-500 dark:text-slate-400">
        <summary className="cursor-pointer">Demo accounts</summary>
        <p className="mt-2">Company <code>acme</code> or <code>globex</code>; users admin@, agent1@, customer1@ (e.g. customer1@acme.test). Password: <code>DemoPass123!</code></p>
      </details>
    </div>
  );
}
