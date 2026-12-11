const mongoose = require('mongoose');
const Ticket = require('../models/ticket.model');
const Comment = require('../models/comment.model');
const Tenant = require('../models/tenant.model');
const User = require('../models/user.model');
const { AppError } = require('../errors/app-error');
const { cacheKey, getOrSet, invalidateTenantCache } = require('../services/cache.service');
const { publishDomainEvent, publishTicketEvent } = require('../services/event.service');

const nextStatus = { open: 'in_progress', in_progress: 'resolved', resolved: 'closed', closed: null };

function escapeRegex(value) {
  return Array.from(value).map((character) => {
    if ('.^$*+?()[]{}|\\'.includes(character)) return `\\${character}`;
    return character;
  }).join('');
}

function visibleFilter(req) { return req.auth.role === 'customer' ? { createdById: req.auth.userId } : {}; }
function plain(document) { return document?.toObject ? document.toObject() : document; }

async function listTickets(req, res) {
  const { status, priority, assigneeId, search, page, limit } = req.validatedQuery;
  const filter = { ...visibleFilter(req) };
  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (assigneeId) filter.assigneeId = assigneeId;
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ title: pattern }, { description: pattern }];
  }
  const queryString = req.originalUrl.split('?')[1] || '';
  const key = cacheKey(req.auth.tenantId, 'tickets', `${req.auth.role}:${req.auth.userId}:${queryString}`);
  const result = await getOrSet(res, key, async () => {
    const [tickets, total] = await Promise.all([
      Ticket.find(filter).populate('assigneeId', 'name email role').populate('createdById', 'name email role')
        .sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Ticket.countDocuments(filter)
    ]);
    return { data: tickets, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
  });
  res.json(result);
}

async function createTicket(req, res) {
  const input = req.body;
  if (req.auth.role === 'customer' && input.assigneeId) {
    throw new AppError(403, 'CUSTOMER_CANNOT_ASSIGN', 'Customers cannot assign tickets.');
  }
  const assigneeId = input.assigneeId || null;
  if (assigneeId) {
    const assignee = await User.findOne({ _id: assigneeId, role: 'agent', active: true });
    if (!assignee) throw new AppError(400, 'INVALID_ASSIGNEE', 'The assignee must be an active agent in this tenant.');
  }
  const tenant = await Tenant.findByIdAndUpdate(req.auth.tenantId, { $inc: { nextTicketNumber: 1 } }, { new: false });
  if (!tenant) throw new AppError(404, 'TENANT_NOT_FOUND', 'The tenant was not found.');
  const ticket = await Ticket.create({
    ticketNumber: tenant.nextTicketNumber,
    title: input.title,
    description: input.description,
    priority: input.priority,
    assigneeId,
    createdById: req.auth.userId
  });
  await invalidateTenantCache(req.auth.tenantId);
  const payload = plain(ticket);
  void publishDomainEvent('ticket.created', req.auth.tenantId, ticket._id, {
    ticketNumber: ticket.ticketNumber, title: ticket.title, createdById: req.auth.userId
  });
  publishTicketEvent('ticket:created', {
    tenantId: req.auth.tenantId,
    ticketId: String(ticket._id),
    customerId: String(ticket.createdById),
    ticket: payload
  });
  res.status(201).json({ data: payload });
}

async function getTicket(req, res) {
  const ticket = await Ticket.findOne({ _id: req.params.ticketId, ...visibleFilter(req) })
    .populate('assigneeId', 'name email role').populate('createdById', 'name email role');
  if (!ticket) throw new AppError(404, 'TICKET_NOT_FOUND', 'The ticket was not found in this tenant.');
  const comments = await Comment.find({ ticketId: ticket._id }).populate('authorId', 'name role')
    .sort({ createdAt: 1 }).limit(200).lean();
  res.json({ data: { ticket: plain(ticket), comments } });
}

async function updateTicket(req, res) {
  const current = await Ticket.findOne({ _id: req.params.ticketId });
  if (!current) throw new AppError(404, 'TICKET_NOT_FOUND', 'The ticket was not found in this tenant.');
  const changes = { ...req.body };
  const statusChanged = Boolean(changes.status && changes.status !== current.status);
  if (statusChanged && nextStatus[current.status] !== changes.status) {
    throw new AppError(409, 'INVALID_STATUS_TRANSITION', `Cannot change status from ${current.status} to ${changes.status}.`);
  }
  if (changes.assigneeId) {
    const assignee = await User.findOne({ _id: changes.assigneeId, role: 'agent', active: true });
    if (!assignee) throw new AppError(400, 'INVALID_ASSIGNEE', 'The assignee must be an active agent in this tenant.');
  }
  if (statusChanged && changes.status === 'closed') changes.closedAt = new Date();
  if (statusChanged && changes.status !== 'closed') changes.closedAt = null;

  const ticket = await Ticket.findOneAndUpdate(
    { _id: req.params.ticketId, status: current.status }, { $set: changes }, { new: true, runValidators: true }
  ).populate('assigneeId', 'name email role').populate('createdById', 'name email role');
  if (!ticket) throw new AppError(409, 'TICKET_CHANGED', 'Reload the ticket before retrying.');
  await invalidateTenantCache(req.auth.tenantId);
  const payload = plain(ticket);
  const eventType = statusChanged ? 'ticket.status_changed' : 'ticket.updated';
  void publishDomainEvent(eventType, req.auth.tenantId, ticket._id, { changes, updatedById: req.auth.userId });
  publishTicketEvent('ticket:updated', {
    tenantId: req.auth.tenantId,
    ticketId: String(ticket._id),
    customerId: String(ticket.createdById?._id || ticket.createdById),
    ticket: payload
  });
  res.json({ data: payload });
}

async function addComment(req, res) {
  const ticket = await Ticket.findOne({ _id: req.params.ticketId, ...visibleFilter(req) });
  if (!ticket) throw new AppError(404, 'TICKET_NOT_FOUND', 'The ticket was not found in this tenant.');
  const comment = await Comment.create({ ticketId: ticket._id, authorId: req.auth.userId, body: req.body.body });
  await Ticket.updateOne({ _id: ticket._id }, { $set: { updatedAt: new Date() } });
  await invalidateTenantCache(req.auth.tenantId);
  const payload = plain(comment);
  void publishDomainEvent('comment.added', req.auth.tenantId, ticket._id, {
    commentId: String(comment._id), authorId: req.auth.userId, body: comment.body
  });
  publishTicketEvent('comment:added', {
    tenantId: req.auth.tenantId,
    ticketId: String(ticket._id),
    customerId: String(ticket.createdById),
    comment: payload
  });
  res.status(201).json({ data: payload });
}

async function deleteTicket(req, res) {
  const ticket = await Ticket.findOneAndDelete({ _id: req.params.ticketId });
  if (!ticket) throw new AppError(404, 'TICKET_NOT_FOUND', 'The ticket was not found in this tenant.');
  await Comment.deleteMany({ ticketId: ticket._id });
  await invalidateTenantCache(req.auth.tenantId);
  void publishDomainEvent('ticket.deleted', req.auth.tenantId, ticket._id, { deletedById: req.auth.userId });
  res.status(204).end();
}

async function ticketStats(req, res) {
  const scope = req.auth.role === 'customer' ? `customer:${req.auth.userId}` : 'staff';
  const key = cacheKey(req.auth.tenantId, 'stats', scope);
  const result = await getOrSet(res, key, async () => {
    // The tenant plugin prepends { tenantId } to every aggregate; customers are narrowed to their own tickets.
    const pipeline = [{ $group: { _id: '$status', count: { $sum: 1 } } }];
    if (req.auth.role === 'customer') pipeline.unshift({ $match: { createdById: new mongoose.Types.ObjectId(req.auth.userId) } });
    const grouped = await Ticket.aggregate(pipeline);
    const counts = { open: 0, in_progress: 0, resolved: 0, closed: 0 };
    for (const row of grouped) counts[row._id] = row.count;
    return { data: { counts, total: Object.values(counts).reduce((sum, count) => sum + count, 0) } };
  });
  res.json(result);
}

module.exports = { listTickets, createTicket, getTicket, updateTicket, addComment, deleteTicket, ticketStats };
