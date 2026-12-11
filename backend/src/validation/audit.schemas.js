const { z } = require('zod');

const auditListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  type: z.string().trim().min(1).max(80).optional()
}).strict();

module.exports = { auditListQuerySchema };
