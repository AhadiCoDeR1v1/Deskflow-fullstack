import Link from 'next/link';
import { logoutAction } from '@/app/actions/auth';
import { Logo } from '@/components/ui';
import { ThemeToggle } from '@/components/ThemeToggle';
import type { SessionUser } from '@/lib/types';
import { NavLinks } from './NavLinks';
import { LiveUpdates } from './LiveUpdates';

const roleStyle: Record<SessionUser['role'], string> = {
  admin: 'bg-purple-100 text-purple-800 dark:bg-purple-500/15 dark:text-purple-300',
  agent: 'bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300',
  customer: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300',
};

// Server Component. Client islands: NavLinks (active link), LiveUpdates (socket), ThemeToggle.
// Logout is a plain <form> posting to a Server Action, so it works without client JavaScript.
export function AppHeader({ session }: { session: SessionUser }) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
        <Link href="/dashboard" aria-label="DeskFlow dashboard">
          <Logo />
        </Link>
        <nav aria-label="Application" className="order-3 w-full sm:order-none sm:w-auto">
          <NavLinks role={session.role} />
        </nav>
        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <LiveUpdates role={session.role} userId={session.id} />
          <div className="hidden text-right leading-tight md:block">
            <p className="text-sm font-semibold text-slate-900 dark:text-white" data-testid="session-name">{session.name}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{session.tenant?.name ?? 'DeskFlow'}</p>
          </div>
          <span className={`rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${roleStyle[session.role]}`} data-testid="session-role">
            {session.role}
          </span>
          <ThemeToggle />
          <form action={logoutAction}>
            <button type="submit" className="btn-secondary px-3 py-1.5">Log out</button>
          </form>
        </div>
      </div>
    </header>
  );
}
