'use client';

// Client boundary: live zod validation (including the confirm-password rule) before calling the Server Action.
import { useState, useTransition, type FormEvent } from 'react';
import Link from 'next/link';
import { registerAction } from '@/app/actions/auth';
import { fieldErrors, registerSchema, type RegisterInput } from '@/lib/schemas';
import { FieldError, FormAlert } from '@/components/ui';

type Field = keyof RegisterInput;

const FIELDS: { name: Field; label: string; type?: string; autoComplete?: string; placeholder?: string; hint?: string }[] = [
  { name: 'companyName', label: 'Company name', autoComplete: 'organization', placeholder: 'Northwind Support' },
  { name: 'tenantSlug', label: 'Company slug (optional)', placeholder: 'northwind', hint: 'Used to sign in. Leave empty to generate it from the company name.' },
  { name: 'adminName', label: 'Your name', autoComplete: 'name', placeholder: 'Ahad' },
  { name: 'email', label: 'Work email', type: 'email', autoComplete: 'email', placeholder: 'you@company.com' },
  { name: 'password', label: 'Password', type: 'password', autoComplete: 'new-password', hint: 'At least 10 characters.' },
  { name: 'confirmPassword', label: 'Confirm password', type: 'password', autoComplete: 'new-password' },
];

export function RegisterForm() {
  const [values, setValues] = useState<RegisterInput>({
    companyName: '', tenantSlug: '', adminName: '', email: '', password: '', confirmPassword: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError(null);
    const parsed = registerSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    startTransition(async () => {
      const result = await registerAction(parsed.data);
      if (result && !result.ok) {
        setServerError(result.error);
        if (result.fieldErrors) setErrors(result.fieldErrors);
      }
    });
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <FormAlert message={serverError} />
      {FIELDS.map((field) => {
        const errorId = `${field.name}-error`;
        const hintId = `${field.name}-hint`;
        const describedBy = [errors[field.name] ? errorId : null, field.hint ? hintId : null].filter(Boolean).join(' ') || undefined;
        return (
          <div key={field.name}>
            <label htmlFor={field.name} className="label">{field.label}</label>
            <input
              id={field.name}
              name={field.name}
              type={field.type ?? 'text'}
              className="input"
              autoComplete={field.autoComplete}
              placeholder={field.placeholder}
              value={values[field.name] ?? ''}
              onChange={(event) => {
                const value = event.target.value;
                setValues((current) => ({ ...current, [field.name]: value }));
                setErrors((current) => ({ ...current, [field.name]: '' }));
              }}
              aria-invalid={Boolean(errors[field.name])}
              aria-describedby={describedBy}
            />
            {field.hint ? <p id={hintId} className="mt-1 text-xs text-slate-500 dark:text-slate-400">{field.hint}</p> : null}
            <FieldError id={errorId} message={errors[field.name]} />
          </div>
        );
      })}
      <button type="submit" className="btn-primary w-full" disabled={pending}>
        {pending ? 'Creating company…' : 'Create company'}
      </button>
      <p className="text-center text-sm text-slate-600 dark:text-slate-400">
        Already registered? <Link href="/login" className="font-semibold text-brand-700 hover:underline dark:text-brand-300">Sign in</Link>
      </p>
    </form>
  );
}
