import { NextResponse, type NextRequest } from 'next/server';
import { ACCESS_COOKIE, REFRESH_COOKIE, accessCookieOptions, refreshCookieOptions, refreshTokenFromSetCookie } from '@/lib/auth-cookies';
import { decodeAccessToken, isExpired, type AccessClaims } from '@/lib/jwt';

const API_URL = (process.env.API_URL || 'http://localhost:4000').replace(/\/$/, '');
const PROTECTED = ['/dashboard', '/tickets', '/admin'];
const AUTH_PAGES = ['/login', '/register'];

async function refresh(req: NextRequest, refreshToken: string) {
  try {
    const response = await fetch(`${API_URL}/api/v1/auth/refresh`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Forwarded-For': req.headers.get('x-forwarded-for') ?? '',
      },
      body: JSON.stringify({ refreshToken }),
      cache: 'no-store',
    });
    if (!response.ok) return null;
    const body = (await response.json()) as { data?: { accessToken?: string } };
    const rotated = refreshTokenFromSetCookie(response.headers);
    if (!body.data?.accessToken || !rotated) return null;
    return { accessToken: body.data.accessToken, refreshToken: rotated };
  } catch {
    return null;
  }
}

/**
 * First line of defence: no valid cookie → /login, expired access token → silent refresh,
 * non-admin on /admin → 403 page. Pages still call getSession() on the server, which makes
 * the API verify the token, so hiding buttons or this middleware alone is never the only check.
 */
export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const isProtected = PROTECTED.some((prefix) => pathname === prefix || pathname.startsWith(prefix + '/'));
  const isAuthPage = AUTH_PAGES.includes(pathname);

  let claims: AccessClaims | null = decodeAccessToken(req.cookies.get(ACCESS_COOKIE)?.value);
  let renewed: { accessToken: string; refreshToken: string } | null = null;

  if (!claims || isExpired(claims)) {
    claims = null;
    const refreshToken = req.cookies.get(REFRESH_COOKIE)?.value;
    if (refreshToken && (isProtected || isAuthPage)) {
      renewed = await refresh(req, refreshToken);
      if (renewed) claims = decodeAccessToken(renewed.accessToken);
    }
  }

  // Pass rotated tokens to this request's Server Components and back to the browser.
  const requestHeaders = new Headers(req.headers);
  if (renewed) {
    req.cookies.set(ACCESS_COOKIE, renewed.accessToken);
    req.cookies.set(REFRESH_COOKIE, renewed.refreshToken);
    requestHeaders.set('cookie', req.cookies.toString());
  }
  const withCookies = (response: NextResponse) => {
    if (renewed) {
      response.cookies.set(ACCESS_COOKIE, renewed.accessToken, accessCookieOptions);
      response.cookies.set(REFRESH_COOKIE, renewed.refreshToken, refreshCookieOptions);
    }
    return response;
  };

  if (isAuthPage && claims) {
    return withCookies(NextResponse.redirect(new URL('/dashboard', req.url)));
  }

  if (isProtected && !claims) {
    const login = new URL('/login', req.url);
    login.searchParams.set('next', pathname + search);
    const response = NextResponse.redirect(login);
    response.cookies.delete(ACCESS_COOKIE);
    response.cookies.delete(REFRESH_COOKIE);
    return response;
  }

  if (claims && (pathname === '/admin' || pathname.startsWith('/admin/')) && claims.role !== 'admin') {
    return withCookies(NextResponse.rewrite(new URL('/403', req.url), { status: 403, request: { headers: requestHeaders } }));
  }

  return withCookies(NextResponse.next({ request: { headers: requestHeaders } }));
}

export const config = {
  matcher: ['/dashboard/:path*', '/tickets/:path*', '/admin/:path*', '/login', '/register'],
};
