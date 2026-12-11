import type { Metadata } from 'next';
import { Forbidden } from '@/components/Forbidden';
import { UsersTable } from '@/components/admin/UsersTable';
import { PageHeader } from '@/components/ui';
import { requireSession } from '@/lib/server/api';

export const metadata: Metadata = { title: 'Users' };

// Admin only. Middleware already rewrites non-admins to /403 (HTTP 403); this server-side check
// is the second guard, and the API's authorize('admin') on /users is the final one.
export default async function AdminUsersPage() {
  const session = await requireSession();
  if (session.role !== 'admin') return <Forbidden role={session.role} />;
  return (
    <div>
      <PageHeader title="Users" description={`People in ${session.tenant?.name ?? 'your company'}. Change a role to grant or remove access.`} />
      <UsersTable currentUserId={session.id} />
    </div>
  );
}
