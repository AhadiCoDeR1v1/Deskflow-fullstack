const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const { readEnv } = require('../config/env');
const { setSocketServer } = require('./io');
const { withTenant } = require('../tenancy/context');
const Ticket = require('../models/ticket.model');

const connectedAgents = new Map();

function socketToken(socket) {
  const authToken = socket.handshake.auth?.token;
  if (authToken) return authToken;
  const header = socket.handshake.headers.authorization || '';
  return /^Bearer\s+(.+)$/i.exec(header)?.[1];
}

function agentPresence(tenantId) {
  const output = [];
  for (const [key, socketIds] of connectedAgents.entries()) {
    const [storedTenantId, userId] = key.split(':');
    if (storedTenantId === String(tenantId) && socketIds.size > 0) output.push(userId);
  }
  return output;
}

function presenceKey(tenantId, userId) { return `${tenantId}:${userId}`; }

async function visibleTickets(user) {
  return withTenant(user.tenantId, () => {
    const filter = user.role === 'customer' ? { createdById: user.userId } : {};
    return Ticket.find(filter).sort({ updatedAt: -1 }).limit(100).lean();
  });
}

async function canReadTicket(user, ticketId) {
  return withTenant(user.tenantId, async () => {
    const filter = { _id: ticketId };
    if (user.role === 'customer') filter.createdById = user.userId;
    return Boolean(await Ticket.exists(filter));
  });
}

function attachSocketServer(httpServer, options = {}) {
  const env = readEnv();
  const io = new Server(httpServer, {
    cors: { origin: options.origin || env.CLIENT_ORIGIN.split(',').map((value) => value.trim()), credentials: true }
  });
  setSocketServer(io);

  io.use((socket, next) => {
    try {
      const token = socketToken(socket);
      if (!token) return next(new Error('UNAUTHORIZED'));
      const claims = jwt.verify(token, env.JWT_ACCESS_SECRET, {
        algorithms: ['HS256'], issuer: 'deskflow-api', audience: 'deskflow-client'
      });
      if (!claims.sub || !claims.tenantId || !['admin', 'agent', 'customer'].includes(claims.role)) {
        return next(new Error('UNAUTHORIZED'));
      }
      socket.data.user = {
        userId: String(claims.sub), tenantId: String(claims.tenantId), role: claims.role, email: claims.email
      };
      next();
    } catch {
      next(new Error('UNAUTHORIZED'));
    }
  });

  io.on('connection', (socket) => {
    const user = socket.data.user;
    const tenantId = user.tenantId;
    const baseRoom = user.role === 'customer' ? `tenant:${tenantId}:customers` : `tenant:${tenantId}:staff`;
    socket.join(baseRoom);
    socket.join(`tenant:${tenantId}`);
    socket.join(`user:${user.userId}`);

    if (user.role === 'agent') {
      const key = presenceKey(tenantId, user.userId);
      if (!connectedAgents.has(key)) connectedAgents.set(key, new Set());
      connectedAgents.get(key).add(socket.id);
      io.to([`tenant:${tenantId}:staff`, `tenant:${tenantId}:customers`]).emit('agents:presence', { tenantId, agentIds: agentPresence(tenantId) });
    }

    socket.emit('agents:presence', { tenantId, agentIds: agentPresence(tenantId) });
    socket.on('ticket:join', async ({ ticketId } = {}, acknowledge = () => {}) => {
      try {
        if (typeof ticketId !== 'string' || !(await canReadTicket(user, ticketId))) {
          return acknowledge({ ok: false, error: 'TICKET_NOT_FOUND' });
        }
        socket.join(`ticket:${ticketId}`);
        const snapshot = await visibleTickets(user);
        acknowledge({ ok: true, snapshot: { tickets: snapshot } });
      } catch {
        acknowledge({ ok: false, error: 'SNAPSHOT_UNAVAILABLE' });
      }
    });

    socket.on('session:resume', async ({ ticketIds = [] } = {}, acknowledge = () => {}) => {
      try {
        const ids = Array.isArray(ticketIds) ? ticketIds.slice(0, 100) : [];
        for (const ticketId of ids) {
          if (typeof ticketId === 'string' && await canReadTicket(user, ticketId)) socket.join(`ticket:${ticketId}`);
        }
        const tickets = await visibleTickets(user);
        acknowledge({ ok: true, snapshot: { tickets } });
      } catch {
        acknowledge({ ok: false, error: 'SNAPSHOT_UNAVAILABLE' });
      }
    });

    socket.on('ticket:leave', ({ ticketId } = {}) => {
      if (typeof ticketId === 'string') socket.leave(`ticket:${ticketId}`);
    });

    socket.on('ticket:typing', async ({ ticketId, isTyping = true } = {}) => {
      if (typeof ticketId !== 'string' || !(await canReadTicket(user, ticketId).catch(() => false))) return;
      const rooms = [`tenant:${tenantId}:staff`, `ticket:${ticketId}`];
      socket.to(rooms).emit('ticket:typing', {
        tenantId, ticketId, userId: user.userId, isTyping: Boolean(isTyping)
      });
    });

    socket.on('disconnect', () => {
      if (user.role !== 'agent') return;
      const key = presenceKey(tenantId, user.userId);
      const sockets = connectedAgents.get(key);
      sockets?.delete(socket.id);
      if (sockets?.size === 0) connectedAgents.delete(key);
      io.to([`tenant:${tenantId}:staff`, `tenant:${tenantId}:customers`]).emit('agents:presence', { tenantId, agentIds: agentPresence(tenantId) });
    });
  });

  return io;
}

module.exports = { attachSocketServer };
