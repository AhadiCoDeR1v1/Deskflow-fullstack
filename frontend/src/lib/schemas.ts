import { z } from 'zod';

// Client-side validation mirrors the backend zod schemas so users get field errors before a request is sent.
export const loginSchema = z.object({
  tenantSlug: z.string().trim().min(2, 'Enter your company slug (for example "acme")').max(60),
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    companyName: z.string().trim().min(2, 'Company name must be at least 2 characters').max(120),
    tenantSlug: z
      .string()
      .trim()
      .max(60)
      .regex(/^([a-z0-9]+(?:-[a-z0-9]+)*)?$/, 'Use lowercase letters, numbers and single hyphens')
      .optional()
      .or(z.literal('')),
    adminName: z.string().trim().min(2, 'Your name must be at least 2 characters').max(120),
    email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
    password: z.string().min(10, 'Password must be at least 10 characters').max(128),
    confirmPassword: z.string().min(1, 'Confirm your password'),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });
export type RegisterInput = z.infer<typeof registerSchema>;

export const ticketSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(160),
  description: z.string().trim().min(3, 'Describe the problem in at least 3 characters').max(10000),
  priority: z.enum(['low', 'medium', 'high']),
});
export type TicketInput = z.infer<typeof ticketSchema>;

export const commentSchema = z.object({
  body: z.string().trim().min(1, 'Write a comment first').max(5000),
});

/** Turns a zod error into { field: firstMessage } for inline field errors. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join('.') || 'form';
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
