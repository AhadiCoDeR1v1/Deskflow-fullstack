import type { Metadata } from 'next';
import { RegisterForm } from '@/components/auth/RegisterForm';

export const metadata: Metadata = { title: 'Register your company' };

// Static shell; the form is the only client component.
export default function RegisterPage() {
  return (
    <div className="card p-6 sm:p-8">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Register your company</h1>
      <p className="mt-1 mb-6 text-sm text-slate-600 dark:text-slate-400">
        This creates a new DeskFlow tenant and makes you its first administrator.
      </p>
      <RegisterForm />
    </div>
  );
}
