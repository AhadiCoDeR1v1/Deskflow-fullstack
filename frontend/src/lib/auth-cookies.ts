// Cookie names and options shared by middleware, route handlers and Server Actions.
// Both tokens live only in httpOnly cookies on the frontend's own domain: JavaScript in the
// browser can never read them, and nothing is written to localStorage.
export const ACCESS_COOKIE = 'df_access';
export const REFRESH_COOKIE = 'df_refresh';

const isProduction = process.env.NODE_ENV === 'production';

export const accessCookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: 'lax' as const,
  path: '/',
  maxAge: 15 * 60,
};

export const refreshCookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: 'lax' as const,
  path: '/',
  maxAge: 30 * 24 * 60 * 60,
};

/** Extracts the backend's rotated refresh token from its Set-Cookie headers (server-to-server only). */
export function refreshTokenFromSetCookie(headers: Headers): string | null {
  const all = typeof headers.getSetCookie === 'function' ? headers.getSetCookie() : [headers.get('set-cookie') ?? ''];
  for (const cookie of all) {
    const match = /(?:^|,\s*)refreshToken=([^;]+)/.exec(cookie);
    if (match && match[1]) return decodeURIComponent(match[1]);
  }
  return null;
}
