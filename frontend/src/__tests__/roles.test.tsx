/** Role-based rendering tests: menus and controls change with the signed-in role. */
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NavLinks } from '@/components/shell/NavLinks';
import { TicketDetailView } from '@/components/tickets/TicketDetailView';
import type { TicketDetail } from '@/hooks/queries';

jest.mock('next/navigation', () => ({ usePathname: () => '/dashboard' }));

describe('NavLinks by role', () => {
  it('shows the Users link to admins only', () => {
    const { unmount } = render(<NavLinks role="admin" />);
    expect(screen.getByRole('link', { name: 'Users' })).toHaveAttribute('href', '/admin/users');
    expect(screen.getByRole('link', { name: 'Dashboard' })).toHaveAttribute('aria-current', 'page');
    unmount();

    render(<NavLinks role="customer" />);
    expect(screen.queryByRole('link', { name: 'Users' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'My tickets' })).toBeInTheDocument();
  });
});

describe('Ticket detail by role', () => {
  const detail: TicketDetail = {
    ticket: { _id: 'a'.repeat(24), ticketNumber: 3, title: 'VPN drops', description: 'Disconnects hourly', priority: 'medium', status: 'open', assigneeId: null, createdById: { _id: 'c1', name: 'Customer One' }, createdAt: '2026-12-01T10:00:00Z', updatedAt: '2026-12-01T10:00:00Z' },
    comments: [],
  };
  const renderAs = (role: 'agent' | 'customer') =>
    render(
      <QueryClientProvider client={new QueryClient()}>
        <TicketDetailView id={detail.ticket._id} initial={detail} role={role} />
      </QueryClientProvider>,
    );

  it('lets agents change status but not customers', () => {
    const { unmount } = renderAs('agent');
    expect(screen.getByLabelText('Change status')).toBeInTheDocument();
    unmount();

    renderAs('customer');
    expect(screen.queryByLabelText('Change status')).not.toBeInTheDocument();
    expect(screen.getByText(/Our support team will update the status/)).toBeInTheDocument();
  });
});
