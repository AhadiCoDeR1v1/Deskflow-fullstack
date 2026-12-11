import Link from 'next/link';
import { SiteFooter, SiteHeader } from '@/components/SiteHeader';
import { StatusBadge } from '@/components/ui';

// Landing page: fully static (SSG). No request data is read, so Next prerenders it at build time.
export const dynamic = 'force-static';

const features = [
  { title: 'Multi-tenant by design', body: 'Every company gets its own space. Data from different tenants never mixes.' },
  { title: 'Live ticket updates', body: 'New tickets and status changes appear for your team instantly, without a refresh.' },
  { title: 'Roles that matter', body: 'Admins manage people, agents work the queue and customers follow their own tickets.' },
  { title: 'Clear workflow', body: 'Open → In progress → Resolved → Closed, enforced by the API so nothing skips a step.' },
];

export default function LandingPage() {
  return (
    <>
      <SiteHeader />
      <main id="main">
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-brand-600 dark:text-brand-400">Support desk for growing teams</p>
            <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl dark:text-white">
              Resolve customer tickets together, in real time.
            </h1>
            <p className="mt-5 max-w-xl text-lg text-slate-600 dark:text-slate-300">
              DeskFlow gives every company its own secure help desk with role-based access, live updates and a
              status workflow your whole team can trust.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/register" className="btn-primary px-5 py-2.5">Create your company</Link>
              <Link href="/pricing" className="btn-secondary px-5 py-2.5">See pricing</Link>
            </div>
          </div>
          <div className="card p-5" aria-hidden="true">
            <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Acme · Ticket queue</p>
            <ul className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
              {[
                { n: 12, t: 'Invoice PDF does not download', s: 'open' as const },
                { n: 11, t: 'VPN disconnects every 10 minutes', s: 'in_progress' as const },
                { n: 10, t: 'Password reset email delayed', s: 'resolved' as const },
                { n: 9, t: 'Add a second billing contact', s: 'closed' as const },
              ].map((row) => (
                <li key={row.n} className="flex items-center justify-between gap-3 py-3">
                  <span className="text-sm text-slate-800 dark:text-slate-200">
                    <span className="mr-2 font-mono text-slate-400">#{row.n}</span>
                    {row.t}
                  </span>
                  <StatusBadge status={row.s} />
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="border-t border-slate-200 bg-white py-16 dark:border-slate-800 dark:bg-slate-900/40">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Everything a support team needs</h2>
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {features.map((feature) => (
                <div key={feature.title} className="card p-5">
                  <h3 className="font-semibold text-slate-900 dark:text-white">{feature.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{feature.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
