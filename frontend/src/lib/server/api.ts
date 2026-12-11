import { cache } from 'react';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { apiUrl } from '@/lib/config';
import { ACCESS_COOKIE, refreshTokenFromSetCookie } from '@/lib/auth-cookies';
import type { ApiErrorBody, SessionUser } from '@/lib/types';

export interface ApiResult<T> {
  ok: boolean;
  status: number;
  data?: T;
  error?: ApiErrorBody;
  headers: Headers;
}

interface CallOptions {
  method?: string;
  body?: unknown;
  token?: string | null;
  forwardedFor?: string | null;
}

/** Low-level server-to-server call to the DeskFlow API. Never runs in the browser. */
export async function callApi<T>(path: string, options: CallOptions = {}): Promise<ApiResult<T>> {
  const requestHeaders: Record<string, string> = { Accept: 'application/json' };
  if (options.body !== undefined) requestHeaders['Content-Type'] = 'application/json';
  if (options.token) requestHeaders.Authorization = `Bearer ${options.token}`;
  if (options.forwardedFor) requestHeaders['X-Forwarded-For'] = options.forwardedFor;

  let response: Response;
  try {
    response = await fetch(`${apiUrl()}/api/v1${path}`, {
      method: options.method ?? 'GET',
      headers: requestHeaders,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      cache: 'no-store',
    });
  } catch {
    return {
      ok: false,
      status: 503,
      error: { code: 'API_UNREACHABLE', message: 'The DeskFlow API is not reachable. Try again shortly.' },
      headers: new Headers(),
    };
  }

  const text = await response.text();
  let json: unknown = null;
  try { json = text ? JSON.parse(text) : null; } catch { json = null; }
  if (!response.ok) {
    const error = (json as { error?: ApiErrorBody } | null)?.error ?? { code: 'HTTP_' + response.status, message: response.statusText };
    return { ok: false, status: response.status, error, headers: response.headers };
  }
  return { ok: true, status: response.status, data: (json as { data: T } | null)?.data as T, headers: response.headers };
}

/** Client IP of the browser request, forwarded so the API's per-IP login limit applies per user. */
export async function clientIp(): Promise<string | null> {
  const h = await headers();
  return h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || null;
}

export async function accessToken(): Promise<string | null> {
  return (await cookies()).get(ACCESS_COOKIE)?.value ?? null;
}

export async function refreshWithToken(refreshToken: string, forwardedFor?: string | null) {
  const result = await callApi<{ accessToken: string }>('/auth/refresh', {
    method: 'POST', body: { refreshToken }, forwardedFor,
  });
  if (!result.ok || !result.data) return null;
  const rotated = refreshTokenFromSetCookie(result.headers);
  return rotated ? { accessToken: result.data.accessToken, refreshToken: rotated } : null;
}

/**
 * Server-side session check, de-duplicated per request with React cache().
 * Middleware only decodes the cookie; this call makes the API verify the JWT signature.
 */
export const getSession = cache(async (): Promise<SessionUser | null> => {
  const token = await accessToken();
  if (!token) return null;
  const result = await callApi<SessionUser>('/auth/me', { token });
  return result.ok && result.data ? result.data : null;
});

/** Use in protected Server Components: redirects to /login when there is no valid session. */
export async function requireSession(): Promise<SessionUser> {
  const session = await getSession();
  if (!session) redirect('/login');
  return session;
}

/** GET helper for Server Components. Returns null on 404 so pages can call notFound(). */
export async function serverGet<T>(path: string): Promise<T | null> {
  const token = await accessToken();
  const result = await callApi<T>(path, { token });
  if (result.status === 401) redirect('/login');
  if (result.status === 404) return null;
  if (!result.ok) throw new Error(result.error?.message ?? 'Request failed');
  return result.data as T;
}
