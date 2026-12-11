const { z } = require('zod');

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Must be a valid id');
const status = z.enum(['open', 'in_progress', 'resolved', 'closed']);
const priority = z.enum(['low', 'medium', 'high']);

const ticketIdParamsSchema = z.object({ ticketId: objectId });
const ticketListQuerySchema = z.object({
  status: status.optional(),
  priority: priority.optional(),
  assigneeId: objectId.optional(),
  search: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
}).strict();

const createTicketSchema = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(3).max(10000),
  priority: priority.default('medium'),
  assigneeId: objectId.nullable().optional()
}).strict();

const updateTicketSchema = z.object({
  title: z.string().trim().min(3).max(160).optional(),
  description: z.string().trim().min(3).max(10000).optional(),
  priority: priority.optional(),
  status: status.optional(),
  assigneeId: objectId.nullable().optional()
}).strict().refine((value) => Object.keys(value).length > 0, 'At least one field must be supplied');

const createCommentSchema = z.object({ body: z.string().trim().min(1).max(5000) }).strict();

module.exports = {
  objectId, status, priority, ticketIdParamsSchema, ticketListQuerySchema,
  createTicketSchema, updateTicketSchema, createCommentSchema
};
