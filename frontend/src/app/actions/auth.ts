'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { ACCESS_COOKIE, REFRESH_COOKIE, accessCookieOptions, refreshCookieOptions, refreshTokenFromSetCookie } from '@/lib/auth-cookies';
import { fieldErrors, loginSchema, registerSchema, type LoginInput, type RegisterInput } from '@/lib/schemas';
import { callApi, clientIp } from '@/lib/server/api';
import type { ActionResult } from '@/lib/types';

/** Only allow redirects back into this site (prevents open-redirects through ?next=). */
function safeNext(next: string | undefined): string {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : '/dashboard';
}

async function storeTokens(accessToken: string, headers: Headers) {
  const refreshToken = refreshTokenFromSetCookie(headers);
  const jar = await cookies();
  jar.set(ACCESS_COOKIE, accessToken, accessCookieOptions);
  if (refreshToken) jar.set(REFRESH_COOKIE, refreshToken, refreshCookieOptions);
}

function apiFieldErrors(details?: { path: string; message: string }[]) {
  if (!details?.length) return undefined;
  return Object.fromEntries(details.map((detail) => [detail.path, detail.message]));
}

export async function loginAction(input: LoginInput, next?: string): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'Please fix the highlighted fields.', fieldErrors: fieldErrors(parsed.error) };

  const result = await callApi<{ accessToken: string }>('/auth/login', {
    method: 'POST', body: parsed.data, forwardedFor: await clientIp(),
  });
  if (!result.ok || !result.data) {
    return { ok: false, error: result.error?.message ?? 'Login failed.', code: result.error?.code, fieldErrors: apiFieldErrors(result.error?.details) };
  }
  await storeTokens(result.data.accessToken, result.headers);
  redirect(safeNext(next));
}

export async function registerAction(input: RegisterInput): Promise<ActionResult> {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'Please fix the highlighted fields.', fieldErrors: fieldErrors(parsed.error) };

  const { confirmPassword: _confirm, tenantSlug, ...rest } = parsed.data;
  void _confirm;
  const body = tenantSlug ? { ...rest, tenantSlug } : rest;
  const result = await callApi<{ accessToken: string }>('/auth/register', { method: 'POST', body });
  if (!result.ok || !result.data) {
    return { ok: false, error: result.error?.message ?? 'Registration failed.', code: result.error?.code, fieldErrors: apiFieldErrors(result.error?.details) };
  }
  await storeTokens(result.data.accessToken, result.headers);
  redirect('/dashboard?welcome=1');
}

export async function logoutAction(): Promise<void> {
  const jar = await cookies();
  const refreshToken = jar.get(REFRESH_COOKIE)?.value;
  // Revoke the refresh session on the API, then remove both cookies.
  if (refreshToken) await callApi('/auth/logout', { method: 'POST', body: { refreshToken } });
  jar.delete(ACCESS_COOKIE);
  jar.delete(REFRESH_COOKIE);
  redirect('/login?loggedOut=1');
}
