const { randomUUID } = require('node:crypto');
const { sendKafkaMessage } = require('../config/kafka');
const { logger } = require('../config/logger');
const { emitTicketEvent } = require('../realtime/io');

async function publishDomainEvent(type, tenantId, ticketId, payload) {
  const event = {
    eventId: randomUUID(),
    type,
    tenantId: String(tenantId),
    ticketId: String(ticketId),
    occurredAt: new Date().toISOString(),
    payload
  };
  const published = await sendKafkaMessage('ticket.events', ticketId, event);
  if (!published) logger.warn({ eventId: event.eventId, type }, 'Domain event was not published');
  return event;
}

function publishTicketEvent(socketEvent, data) {
  emitTicketEvent(socketEvent, data);
}

module.exports = { publishDomainEvent, publishTicketEvent };
