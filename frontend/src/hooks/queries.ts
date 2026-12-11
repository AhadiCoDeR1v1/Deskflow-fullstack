'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { bff, toQueryString, ApiError } from '@/lib/client-api';
import type { Comment, Paginated, Role, TenantUser, Ticket, TicketPriority, TicketStatus } from '@/lib/types';

export interface TicketFilters {
  status?: TicketStatus | '';
  priority?: TicketPriority | '';
  search?: string;
  page?: number;
  limit?: number;
}

export interface TicketDetail {
  ticket: Ticket;
  comments: Comment[];
}

export const queryKeys = {
  tickets: (filters: TicketFilters) => ['tickets', filters] as const,
  allTickets: ['tickets'] as const,
  ticket: (id: string) => ['ticket', id] as const,
  users: ['users'] as const,
};

/** Paginated, filterable ticket list (client-side fetching via TanStack Query). */
export function useTickets(filters: TicketFilters) {
  return useQuery({
    queryKey: queryKeys.tickets(filters),
    queryFn: () =>
      bff<Paginated<Ticket>>(
        `/tickets${toQueryString({
          status: filters.status,
          priority: filters.priority,
          search: filters.search,
          page: filters.page ?? 1,
          limit: filters.limit ?? 10,
        })}`,
      ),
    placeholderData: keepPreviousData,
  });
}

export function useTicket(id: string, initialData?: TicketDetail) {
  return useQuery({
    queryKey: queryKeys.ticket(id),
    queryFn: async () => (await bff<{ data: TicketDetail }>(`/tickets/${id}`)).data,
    initialData,
  });
}

/**
 * Optimistic status change: the badge updates immediately, and if the API rejects the
 * transition (409) the previous ticket is restored from the snapshot taken in onMutate.
 */
export function useUpdateTicketStatus(id: string) {
  const queryClient = useQueryClient();
  return useMutation<Ticket, ApiError, TicketStatus, { previous?: TicketDetail }>({
    mutationFn: async (status) => (await bff<{ data: Ticket }>(`/tickets/${id}`, { method: 'PATCH', body: { status } })).data,
    onMutate: async (status) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.ticket(id) });
      const previous = queryClient.getQueryData<TicketDetail>(queryKeys.ticket(id));
      if (previous) {
        queryClient.setQueryData<TicketDetail>(queryKeys.ticket(id), {
          ...previous,
          ticket: { ...previous.ticket, status },
        });
      }
      return { previous };
    },
    onError: (_error, _status, context) => {
      if (context?.previous) queryClient.setQueryData(queryKeys.ticket(id), context.previous);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.ticket(id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.allTickets });
    },
  });
}

export function useAddComment(id: string) {
  const queryClient = useQueryClient();
  return useMutation<Comment, ApiError, string>({
    mutationFn: async (body) => (await bff<{ data: Comment }>(`/tickets/${id}/comments`, { method: 'POST', body: { body } })).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.ticket(id) }),
  });
}

export function useUsers() {
  return useQuery({
    queryKey: queryKeys.users,
    queryFn: () => bff<Paginated<TenantUser>>('/users?page=1&limit=100'),
  });
}

export function useUpdateRole() {
  const queryClient = useQueryClient();
  return useMutation<TenantUser, ApiError, { userId: string; role: Role }>({
    mutationFn: async ({ userId, role }) =>
      (await bff<{ data: TenantUser }>(`/users/${userId}/role`, { method: 'PATCH', body: { role } })).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.users }),
  });
}
