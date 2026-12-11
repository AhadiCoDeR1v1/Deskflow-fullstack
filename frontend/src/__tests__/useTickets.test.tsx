/** Data-hook test: useTickets builds the BFF URL from the filters and returns the mocked API data. */
import type { ReactNode } from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useTickets } from '@/hooks/queries';

const apiResponse = {
  data: [
    { _id: 't1', ticketNumber: 7, title: 'Printer offline', description: 'x', priority: 'high', status: 'open', assigneeId: null, createdById: 'u1', createdAt: '2026-12-01T10:00:00Z', updatedAt: '2026-12-01T10:00:00Z' },
  ],
  pagination: { page: 2, limit: 5, total: 6, pages: 2 },
};

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe('useTickets', () => {
  const fetchMock = jest.fn();
  beforeEach(() => {
    fetchMock.mockResolvedValue({ ok: true, status: 200, text: async () => JSON.stringify(apiResponse) });
    global.fetch = fetchMock as unknown as typeof fetch;
  });
  afterEach(() => jest.resetAllMocks());

  it('requests filtered, paginated tickets from the proxy and exposes the result', async () => {
    const { result } = renderHook(() => useTickets({ status: 'open', priority: 'high', search: 'printer', page: 2, limit: 5 }), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/bff/tickets?status=open&priority=high&search=printer&page=2&limit=5',
      expect.objectContaining({ method: 'GET', credentials: 'same-origin' }),
    );
    expect(result.current.data?.data[0].title).toBe('Printer offline');
    expect(result.current.data?.pagination.total).toBe(6);
  });

  it('surfaces the API error message when the request fails', async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, status: 403, text: async () => JSON.stringify({ error: { code: 'FORBIDDEN', message: 'Your role cannot perform this action.' } }) });
    const { result } = renderHook(() => useTickets({ page: 1 }), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error?.message).toBe('Your role cannot perform this action.');
  });
});
