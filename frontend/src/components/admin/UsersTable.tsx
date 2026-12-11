'use client';

// Client boundary: role <select> per row with a mutation, toasts and inline errors.
import { useState } from 'react';
import { toast } from 'sonner';
import { useUpdateRole, useUsers } from '@/hooks/queries';
import type { Role } from '@/lib/types';
import { FormAlert, Skeleton } from '@/components/ui';

const ROLES: Role[] = ['admin', 'agent', 'customer'];

export function UsersTable({ currentUserId }: { currentUserId: string }) {
  const { data, isLoading, isError, error } = useUsers();
  const updateRole = useUpdateRole();
  const [rowError, setRowError] = useState<{ id: string; message: string } | null>(null);

  if (isLoading) {
    return (
      <div className="space-y-2" aria-busy="true" aria-label="Loading users">
        {Array.from({ length: 5 }).map((_, index) => <Skeleton key={index} className="h-14" />)}
      </div>
    );
  }
  if (isError) return <FormAlert message={error instanceof Error ? error.message : 'Could not load users.'} />;

  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-800" data-testid="users-table">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-900 dark:text-slate-400">
            <tr>
              <th scope="col" className="px-4 py-3">Name</th>
              <th scope="col" className="px-4 py-3">Email</th>
              <th scope="col" className="px-4 py-3">Role</th>
              <th scope="col" className="hidden px-4 py-3 md:table-cell">Joined</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {data?.data.map((user) => (
              <tr key={user.id}>
                <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">
                  {user.name}
                  {user.id === currentUserId ? <span className="ml-2 text-xs text-slate-500">(you)</span> : null}
                </td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{user.email}</td>
                <td className="px-4 py-3">
                  <label htmlFor={`role-${user.id}`} className="sr-only">Role for {user.name}</label>
                  <select
                    id={`role-${user.id}`}
                    className="input w-36 py-1.5"
                    value={user.role}
                    disabled={updateRole.isPending}
                    onChange={(event) => {
                      const role = event.target.value as Role;
                      setRowError(null);
                      updateRole.mutate(
                        { userId: user.id, role },
                        {
                          onSuccess: (updated) => toast.success(`${updated.name} is now ${updated.role}`),
                          onError: (apiError) => {
                            setRowError({ id: user.id, message: apiError.message });
                            toast.error(apiError.message);
                          },
                        },
                      );
                    }}
                  >
                    {ROLES.map((role) => <option key={role} value={role}>{role}</option>)}
                  </select>
                  {rowError?.id === user.id ? <p role="alert" className="field-error">{rowError.message}</p> : null}
                </td>
                <td className="hidden px-4 py-3 text-slate-500 md:table-cell dark:text-slate-400">{new Date(user.createdAt).toLocaleDateString('en-GB')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
