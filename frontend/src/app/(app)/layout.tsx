import type { ReactNode } from 'react';
import { AppHeader } from '@/components/shell/AppHeader';
import { requireSession } from '@/lib/server/api';

// Shared application shell for every signed-in page. The session is checked HERE on the server
// (the API verifies the JWT), in addition to middleware — so hiding links is never the only guard.
export default async function AppLayout({ children }: { children: ReactNode }) {
  const session = await requireSession();
  return (
    <>
      <AppHeader session={session} />
      <main id="main" className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {children}
      </main>
    </>
  );
}
