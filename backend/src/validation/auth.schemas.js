const { z } = require('zod');

const email = z.string().trim().email().max(254).transform((value) => value.toLowerCase());
const password = z.string().min(10).max(128);

const registerSchema = z.object({
  companyName: z.string().trim().min(2).max(120),
  tenantSlug: z.string().trim().min(2).max(60).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).optional(),
  adminName: z.string().trim().min(2).max(120),
  email,
  password
}).strict();

const loginSchema = z.object({
  tenantSlug: z.string().trim().min(2).max(60).transform((value) => value.toLowerCase()),
  email,
  password: z.string().min(1).max(128)
}).strict();

module.exports = { registerSchema, loginSchema };
