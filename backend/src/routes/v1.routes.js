const express = require('express');
const { requireAuth, authorize } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate');
const auth = require('../controllers/auth.controller');
const users = require('../controllers/user.controller');
const tickets = require('../controllers/ticket.controller');
const audit = require('../controllers/audit.controller');
const Tenant = require('../models/tenant.model');
const { AppError } = require('../errors/app-error');
const { registerSchema, loginSchema } = require('../validation/auth.schemas');
const { userIdParamsSchema, updateRoleSchema, userListQuerySchema } = require('../validation/user.schemas');
const {
  ticketIdParamsSchema, ticketListQuerySchema, createTicketSchema, updateTicketSchema, createCommentSchema
} = require('../validation/ticket.schemas');
const { auditListQuerySchema } = require('../validation/audit.schemas');
const { plans } = require('../data/plans');

const router = express.Router();
const authRouter = express.Router();

authRouter.post('/register', validate(registerSchema), auth.register);
authRouter.post('/login', validate(loginSchema), auth.login);
authRouter.post('/refresh', auth.refresh);
authRouter.post('/logout', auth.logout);
authRouter.get('/me', requireAuth, auth.me);
router.use('/auth', authRouter);

// Public: pricing plans for the marketing site (no tenant data involved).
router.get('/plans', (req, res) => {
  res.set('Cache-Control', 'public, max-age=60');
  res.json({ data: plans });
});

router.get('/tenants/me', requireAuth, async (req, res) => {
  const tenant = await Tenant.findById(req.auth.tenantId).select('name slug');
  if (!tenant) throw new AppError(404, 'TENANT_NOT_FOUND', 'The tenant was not found.');
  res.json({ data: { id: String(tenant._id), name: tenant.name, slug: tenant.slug } });
});

router.get('/users', requireAuth, authorize('admin'), validate(userListQuerySchema, 'query'), users.listUsers);
router.patch('/users/:userId/role', requireAuth, authorize('admin'),
  validate(userIdParamsSchema, 'params'), validate(updateRoleSchema), users.updateRole);

router.get('/tickets', requireAuth, validate(ticketListQuerySchema, 'query'), tickets.listTickets);
router.post('/tickets', requireAuth, validate(createTicketSchema), tickets.createTicket);
router.get('/tickets/:ticketId', requireAuth, validate(ticketIdParamsSchema, 'params'), tickets.getTicket);
router.patch('/tickets/:ticketId', requireAuth, authorize('admin', 'agent'),
  validate(ticketIdParamsSchema, 'params'), validate(updateTicketSchema), tickets.updateTicket);
router.delete('/tickets/:ticketId', requireAuth, authorize('admin'),
  validate(ticketIdParamsSchema, 'params'), tickets.deleteTicket);
router.post('/tickets/:ticketId/comments', requireAuth,
  validate(ticketIdParamsSchema, 'params'), validate(createCommentSchema), tickets.addComment);

// All roles: staff get tenant-wide counts, customers get counts of their own tickets.
router.get('/stats', requireAuth, tickets.ticketStats);
router.get('/audit', requireAuth, authorize('admin'), validate(auditListQuerySchema, 'query'), audit.listAuditLogs);

module.exports = router;
