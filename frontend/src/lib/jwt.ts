import type { Role } from './types';

export interface AccessClaims {
  sub: string;
  tenantId: string;
  role: Role;
  email?: string;
  exp: number;
}

/**
 * Reads the JWT payload WITHOUT verifying the signature.
 * Only used for routing decisions in middleware (is there a token, has it expired, which role).
 * Every data request is still authorised by the API, which verifies the signature.
 */
export function decodeAccessToken(token: string | undefined | null): AccessClaims | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const json = typeof atob === 'function' ? atob(padded) : Buffer.from(padded, 'base64').toString('binary');
    const claims = JSON.parse(json) as Partial<AccessClaims>;
    if (!claims.sub || !claims.tenantId || !claims.role || typeof claims.exp !== 'number') return null;
    return claims as AccessClaims;
  } catch {
    return null;
  }
}

/** True when the token expires within `skewSeconds` (refresh slightly early to avoid races). */
export function isExpired(claims: AccessClaims, skewSeconds = 15): boolean {
  return claims.exp * 1000 <= Date.now() + skewSeconds * 1000;
}
