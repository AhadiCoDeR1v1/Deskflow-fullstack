'use client';

// Client boundary: controlled inputs, instant zod validation and pending state need browser JS.
// Submission goes to a Server Action, which talks to the API and sets the httpOnly cookies.
import { useState, useTransition, type FormEvent } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { loginAction } from '@/app/actions/auth';
import { fieldErrors, loginSchema, type LoginInput } from '@/lib/schemas';
import { FieldError, FormAlert } from '@/components/ui';

export function LoginForm() {
  const searchParams = useSearchParams();
  const [values, setValues] = useState<LoginInput>({ tenantSlug: '', email: '', password: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const update = (field: keyof LoginInput) => (event: { target: { value: string } }) => {
    setValues((current) => ({ ...current, [field]: event.target.value }));
    setErrors((current) => ({ ...current, [field]: '' }));
  };

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError(null);
    const parsed = loginSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    startTransition(async () => {
      const result = await loginAction(parsed.data, searchParams.get('next') ?? undefined);
      // On success the action redirects; we only get here when the API rejected the login.
      if (result && !result.ok) {
        setServerError(result.error);
        if (result.fieldErrors) setErrors(result.fieldErrors);
      }
    });
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4" aria-describedby={serverError ? 'login-error' : undefined}>
      {searchParams.get('loggedOut') ? (
        <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300">You have been logged out.</p>
      ) : null}
      <div id="login-error">
        <FormAlert message={serverError} />
      </div>
      <div>
        <label htmlFor="tenantSlug" className="label">Company</label>
        <input
          id="tenantSlug" name="tenantSlug" className="input" autoComplete="organization" placeholder="acme"
          value={values.tenantSlug} onChange={update('tenantSlug')}
          aria-invalid={Boolean(errors.tenantSlug)} aria-describedby={errors.tenantSlug ? 'tenantSlug-error' : undefined}
        />
        <FieldError id="tenantSlug-error" message={errors.tenantSlug} />
      </div>
      <div>
        <label htmlFor="email" className="label">Email</label>
        <input
          id="email" name="email" type="email" className="input" autoComplete="email" placeholder="you@company.com"
          value={values.email} onChange={update('email')}
          aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'email-error' : undefined}
        />
        <FieldError id="email-error" message={errors.email} />
      </div>
      <div>
        <label htmlFor="password" className="label">Password</label>
        <input
          id="password" name="password" type="password" className="input" autoComplete="current-password"
          value={values.password} onChange={update('password')}
          aria-invalid={Boolean(errors.password)} aria-describedby={errors.password ? 'password-error' : undefined}
        />
        <FieldError id="password-error" message={errors.password} />
      </div>
      <button type="submit" className="btn-primary w-full" disabled={pending}>
        {pending ? 'Signing in…' : 'Sign in'}
      </button>
      <p className="text-center text-sm text-slate-600 dark:text-slate-400">
        New to DeskFlow? <Link href="/register" className="font-semibold text-brand-700 hover:underline dark:text-brand-300">Register your company</Link>
      </p>
    </form>
  );
}
