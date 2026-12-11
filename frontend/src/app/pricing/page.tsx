import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteFooter, SiteHeader } from '@/components/SiteHeader';
import { apiUrl } from '@/lib/config';
import type { Plan } from '@/lib/types';

export const metadata: Metadata = { title: 'Pricing' };

// Incremental Static Regeneration: the page is prerendered at build time and regenerated in the
// background at most every 120 seconds, so price changes in GET /api/v1/plans appear without a redeploy.
export const revalidate = 120;

const FALLBACK_PLANS: Plan[] = [
  { id: 'free', name: 'Free', priceMonthly: 0, currency: 'USD', description: 'For small teams trying DeskFlow.', features: ['2 agents', '100 tickets per month'], highlighted: false },
  { id: 'pro', name: 'Pro', priceMonthly: 29, currency: 'USD', description: 'For growing support teams.', features: ['15 agents', '5,000 tickets per month'], highlighted: true },
  { id: 'enterprise', name: 'Enterprise', priceMonthly: 99, currency: 'USD', description: 'For organisations with advanced needs.', features: ['Unlimited agents', 'Unlimited tickets'], highlighted: false },
];

async function getPlans(): Promise<{ plans: Plan[]; live: boolean }> {
  try {
    const response = await fetch(`${apiUrl()}/api/v1/plans`, { next: { revalidate: 120 } });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const body = (await response.json()) as { data: Plan[] };
    return { plans: body.data, live: true };
  } catch {
    // The API may be unreachable during a CI build; show the catalogue and regenerate on the next revalidation.
    return { plans: FALLBACK_PLANS, live: false };
  }
}

export default async function PricingPage() {
  const { plans, live } = await getPlans();
  const generatedAt = new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC';

  return (
    <>
      <SiteHeader />
      <main id="main" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">Simple, transparent pricing</h1>
          <p className="mt-4 text-lg text-slate-600 dark:text-slate-300">Start free and upgrade when your support team grows.</p>
        </div>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {plans.map((plan) => (
            <article
              key={plan.id}
              data-testid={`plan-${plan.id}`}
              className={`card flex flex-col p-6 ${plan.highlighted ? 'ring-2 ring-brand-500 dark:ring-brand-400' : ''}`}
            >
              {plan.highlighted ? (
                <p className="mb-2 w-fit rounded-full bg-brand-100 px-3 py-0.5 text-xs font-semibold text-brand-800 dark:bg-brand-500/20 dark:text-brand-200">Most popular</p>
              ) : null}
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">{plan.name}</h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{plan.description}</p>
              <p className="mt-5 text-4xl font-extrabold text-slate-900 dark:text-white">
                ${plan.priceMonthly}
                <span className="text-base font-medium text-slate-500 dark:text-slate-400">/month</span>
              </p>
              <ul className="mt-6 flex-1 space-y-2 text-sm text-slate-700 dark:text-slate-300">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex gap-2">
                    <span aria-hidden="true" className="text-emerald-600 dark:text-emerald-400">✓</span>
                    {feature}
                  </li>
                ))}
              </ul>
              <Link href="/register" className={`${plan.highlighted ? 'btn-primary' : 'btn-secondary'} mt-6`}>
                Choose {plan.name}
              </Link>
            </article>
          ))}
        </div>
        <p className="mt-10 text-center text-xs text-slate-500 dark:text-slate-400">
          Plans {live ? 'loaded from GET /api/v1/plans' : 'from the built-in catalogue (API unavailable at build)'} · page generated {generatedAt} · revalidates every 120 s
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
