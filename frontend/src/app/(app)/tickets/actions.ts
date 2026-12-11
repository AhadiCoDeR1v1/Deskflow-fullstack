'use server';

import { revalidatePath } from 'next/cache';
import { fieldErrors, ticketSchema, type TicketInput } from '@/lib/schemas';
import { accessToken, callApi } from '@/lib/server/api';
import type { ActionResult, Ticket } from '@/lib/types';

/**
 * Server Action for "New ticket". Runs on the server: validates again with zod (never trust the
 * client), reads the access token from the httpOnly cookie and calls POST /api/v1/tickets.
 */
export async function createTicketAction(input: TicketInput): Promise<ActionResult<Ticket>> {
  const parsed = ticketSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: 'Please fix the highlighted fields.', fieldErrors: fieldErrors(parsed.error) };
  }
  const result = await callApi<Ticket>('/tickets', { method: 'POST', body: parsed.data, token: await accessToken() });
  if (!result.ok || !result.data) {
    return { ok: false, error: result.error?.message ?? 'The ticket could not be created.', code: result.error?.code };
  }
  revalidatePath('/dashboard');
  return { ok: true, data: result.data };
}
