/** Server-side base URL of the DeskFlow API (never sent to the browser). */
export function apiUrl(): string {
  return (process.env.API_URL || 'http://localhost:4000').replace(/\/$/, '');
}

/** Browser-reachable Socket.IO URL for live updates. */
export const SOCKET_URL = (process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:4000').replace(/\/$/, '');
