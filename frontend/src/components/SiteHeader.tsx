import Link from 'next/link';
import { Logo } from './ui';
import { ThemeToggle } from './ThemeToggle';

// Server Component header for the public pages; only ThemeToggle is a client island.
export function SiteHeader() {
  return (
    <header className="border-b border-slate-200 bg-white/80 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/" aria-label="DeskFlow home">
          <Logo />
        </Link>
        <nav aria-label="Main" className="flex items-center gap-1 sm:gap-2">
          <Link href="/pricing" className="btn-ghost px-3">Pricing</Link>
          <Link href="/login" className="btn-ghost px-3">Log in</Link>
          <Link href="/register" className="btn-primary hidden px-3 sm:inline-flex">Start free</Link>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-slate-200 py-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
      DeskFlow · AWT Lab Assignment 4 · Built with Next.js 15, React 19 and Tailwind CSS 4
    </footer>
  );
}
