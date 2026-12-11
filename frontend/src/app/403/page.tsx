import type { Metadata } from 'next';
import { Forbidden } from '@/components/Forbidden';
import { SiteHeader } from '@/components/SiteHeader';

export const metadata: Metadata = { title: '403 Forbidden' };

// Static error page. Middleware rewrites non-admins on /admin/* here with HTTP status 403.
export default function ForbiddenPage() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="px-4">
        <Forbidden />
      </main>
    </>
  );
}
