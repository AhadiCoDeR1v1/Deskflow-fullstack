import { NextResponse, type NextRequest } from 'next/server';
import { cookies } from 'next/headers';
import { ACCESS_COOKIE, REFRESH_COOKIE, accessCookieOptions, refreshCookieOptions } from '@/lib/auth-cookies';
import { decodeAccessToken, isExpired } from '@/lib/jwt';
import { refreshWithToken } from '@/lib/server/api';

// Socket.IO authenticates in its handshake, which cannot send httpOnly cookies cross-origin.
// The live-update client asks this same-origin route for the current short-lived access token and
// keeps it in memory only (never in localStorage). The route refreshes the token if it has expired.
export async function GET(req: NextRequest) {
  const jar = await cookies();
  let token = jar.get(ACCESS_COOKIE)?.value;
  const claims = decodeAccessToken(token);
  if (!claims || isExpired(claims, 60)) {
    const refreshToken = jar.get(REFRESH_COOKIE)?.value;
    const renewed = refreshToken ? await refreshWithToken(refreshToken, req.headers.get('x-forwarded-for')) : null;
    if (!renewed) {
      return NextResponse.json({ error: { code: 'UNAUTHENTICATED', message: 'Sign in again.' } }, { status: 401 });
    }
    jar.set(ACCESS_COOKIE, renewed.accessToken, accessCookieOptions);
    jar.set(REFRESH_COOKIE, renewed.refreshToken, refreshCookieOptions);
    token = renewed.accessToken;
  }
  return NextResponse.json({ token }, { headers: { 'Cache-Control': 'no-store' } });
}
