const { z } = require('zod');
const { objectId } = require('./ticket.schemas');

const userIdParamsSchema = z.object({ userId: objectId });
const updateRoleSchema = z.object({ role: z.enum(['admin', 'agent', 'customer']) }).strict();
const userListQuerySchema = z.object({
  role: z.enum(['admin', 'agent', 'customer']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
}).strict();

module.exports = { userIdParamsSchema, updateRoleSchema, userListQuerySchema };
