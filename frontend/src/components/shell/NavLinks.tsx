'use client';

// Client boundary: needs usePathname() to highlight the current page.
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Role } from '@/lib/types';

export interface NavItem {
  href: string;
  label: string;
}

/** Menus change by role. This is only presentation — the server and API enforce the real rules. */
export function navItemsFor(role: Role): NavItem[] {
  const items: NavItem[] = [
    { href: '/dashboard', label: 'Dashboard' },
    { href: '/tickets', label: role === 'customer' ? 'My tickets' : 'Tickets' },
  ];
  if (role === 'admin') items.push({ href: '/admin/users', label: 'Users' });
  return items;
}

export function NavLinks({ role }: { role: Role }) {
  const pathname = usePathname();
  return (
    <ul className="flex flex-wrap items-center gap-1">
      {navItemsFor(role).map((item) => {
        const active = pathname === item.href || pathname.startsWith(item.href + '/');
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                active
                  ? 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
              }`}
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
