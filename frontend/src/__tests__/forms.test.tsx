/** Form-validation tests (2): login and company registration validate with zod before any request. */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LoginForm } from '@/components/auth/LoginForm';
import { RegisterForm } from '@/components/auth/RegisterForm';
import { loginAction, registerAction } from '@/app/actions/auth';

jest.mock('@/app/actions/auth', () => ({
  loginAction: jest.fn(),
  registerAction: jest.fn(),
  logoutAction: jest.fn(),
}));
jest.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(),
}));

describe('LoginForm validation', () => {
  it('shows field-level errors and does not call the server when fields are empty or invalid', async () => {
    render(<LoginForm />);
    await userEvent.type(screen.getByLabelText('Email'), 'not-an-email');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Enter your company slug (for example "acme")')).toBeInTheDocument();
    expect(screen.getByText('Enter a valid email address')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true');
    expect(loginAction).not.toHaveBeenCalled();
  });

  it('shows the server error inline when the API rejects the credentials', async () => {
    (loginAction as jest.Mock).mockResolvedValueOnce({ ok: false, error: 'The tenant slug, email, or password is incorrect.' });
    render(<LoginForm />);
    await userEvent.type(screen.getByLabelText('Company'), 'acme');
    await userEvent.type(screen.getByLabelText('Email'), 'agent1@acme.test');
    await userEvent.type(screen.getByLabelText('Password'), 'wrong-password');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByTestId('form-error')).toHaveTextContent('The tenant slug, email, or password is incorrect.');
    expect(loginAction).toHaveBeenCalledWith({ tenantSlug: 'acme', email: 'agent1@acme.test', password: 'wrong-password' }, undefined);
  });
});

describe('RegisterForm validation', () => {
  it('rejects a short password and mismatched confirmation', async () => {
    render(<RegisterForm />);
    await userEvent.type(screen.getByLabelText('Company name'), 'Northwind');
    await userEvent.type(screen.getByLabelText('Your name'), 'Ahad');
    await userEvent.type(screen.getByLabelText('Work email'), 'owner@northwind.test');
    await userEvent.type(screen.getByLabelText('Password'), 'short');
    await userEvent.type(screen.getByLabelText('Confirm password'), 'different');
    await userEvent.click(screen.getByRole('button', { name: 'Create company' }));

    expect(await screen.findByText('Password must be at least 10 characters')).toBeInTheDocument();
    expect(screen.getByText('Passwords do not match')).toBeInTheDocument();
    expect(registerAction).not.toHaveBeenCalled();
  });
});
