/** Component tests (2): StatusBadge and Pagination. */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Pagination, StatusBadge } from '@/components/ui';

describe('StatusBadge', () => {
  it('shows a human label and marks the status for styling', () => {
    render(<StatusBadge status="in_progress" />);
    const badge = screen.getByText('In progress');
    expect(badge).toBeInTheDocument();
    expect(badge).toHaveAttribute('data-status', 'in_progress');
  });
});

describe('Pagination', () => {
  it('disables Previous on the first page and requests the next page', async () => {
    const onChange = jest.fn();
    render(<Pagination page={1} pages={3} total={25} onChange={onChange} />);

    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
    expect(screen.getByText(/25 tickets/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(onChange).toHaveBeenCalledWith(2);
  });
});
