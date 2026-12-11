import { NextResponse, type NextRequest } from 'next/server';
import { cookies } from 'next/headers';
import { apiUrl } from '@/lib/config';
import { ACCESS_COOKIE, REFRESH_COOKIE, accessCookieOptions, refreshCookieOptions } from '@/lib/auth-cookies';
import { refreshWithToken } from '@/lib/server/api';

// Backend-for-frontend proxy: TanStack Query in the browser calls /api/bff/*, this handler adds the
// access token from the httpOnly cookie and forwards to the API. Tokens never reach browser JavaScript.
const ALLOWED_ROOTS = new Set(['tickets', 'stats', 'users', 'plans']);

type Context = { params: Promise<{ path: string[] }> };

async function forward(req: NextRequest, path: string[], token: string | undefined, body: string | undefined) {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const ip = req.headers.get('x-forwarded-for');
  if (ip) headers['X-Forwarded-For'] = ip;
  return fetch(`${apiUrl()}/api/v1/${path.map(encodeURIComponent).join('/')}${req.nextUrl.search}`, {
    method: req.method,
    headers,
    body,
    cache: 'no-store',
  });
}

async function handle(req: NextRequest, context: Context) {
  const { path } = await context.params;
  if (!path?.length || !ALLOWED_ROOTS.has(path[0])) {
    return NextResponse.json({ error: { code: 'NOT_FOUND', message: 'Unknown API route.' } }, { status: 404 });
  }

  const jar = await cookies();
  const body = req.method === 'GET' || req.method === 'HEAD' ? undefined : await req.text();
  let response: Response;
  try {
    response = await forward(req, path, jar.get(ACCESS_COOKIE)?.value, body);
    // Access token expired while the page was open: rotate once and retry transparently.
    if (response.status === 401) {
      const refreshToken = jar.get(REFRESH_COOKIE)?.value;
      const renewed = refreshToken ? await refreshWithToken(refreshToken, req.headers.get('x-forwarded-for')) : null;
      if (renewed) {
        jar.set(ACCESS_COOKIE, renewed.accessToken, accessCookieOptions);
        jar.set(REFRESH_COOKIE, renewed.refreshToken, refreshCookieOptions);
        response = await forward(req, path, renewed.accessToken, body);
      }
    }
  } catch {
    return NextResponse.json(
      { error: { code: 'API_UNREACHABLE', message: 'The DeskFlow API is not reachable.' } },
      { status: 503 },
    );
  }

  const out = new NextResponse(response.status === 204 ? null : await response.text(), { status: response.status });
  out.headers.set('Content-Type', response.headers.get('content-type') ?? 'application/json');
  const cacheHeader = response.headers.get('x-cache');
  if (cacheHeader) out.headers.set('X-Cache', cacheHeader);
  out.headers.set('Cache-Control', 'no-store');
  return out;
}

export { handle as GET, handle as POST, handle as PATCH, handle as DELETE };
