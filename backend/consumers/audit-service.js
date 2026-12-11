require('dotenv').config();

const { Kafka, logLevel } = require('kafkajs');
const { readEnv } = require('../src/config/env');
const { logger } = require('../src/config/logger');
const { connectMongo, disconnectMongo } = require('../src/config/mongo');
const { withTenant } = require('../src/tenancy/context');
const AuditLog = require('../src/models/audit-log.model');

async function storeEvent(event) {
  return withTenant(event.tenantId, async () => {
    if (await AuditLog.findOne({ eventId: event.eventId })) return false;
    try {
      await AuditLog.create({
        eventId: event.eventId,
        type: event.type,
        ticketId: event.ticketId,
        occurredAt: new Date(event.occurredAt),
        payload: event.payload || {}
      });
      return true;
    } catch (error) {
      if (error.code === 11000) return false;
      throw error;
    }
  });
}

async function main() {
  const env = readEnv();
  await connectMongo(env.MONGODB_URI);
  const kafka = new Kafka({
    clientId: 'deskflow-audit-service',
    brokers: env.KAFKA_BROKERS.split(',').map((value) => value.trim()),
    connectionTimeout: 2000,
    retry: { initialRetryTime: 250, retries: 5 },
    logLevel: logLevel.NOTHING
  });
  const consumer = kafka.consumer({ groupId: 'audit-service' });
  await consumer.connect();
  await consumer.subscribe({ topic: 'ticket.events', fromBeginning: true });
  logger.info('Audit consumer subscribed to ticket.events');

  await consumer.run({
    eachMessage: async ({ message }) => {
      const event = JSON.parse(message.value.toString());
      const inserted = await storeEvent(event);
      logger.info({ eventId: event.eventId, inserted }, 'Audit event processed');
    }
  });

  const shutdown = async () => {
    await Promise.allSettled([consumer.disconnect(), disconnectMongo()]);
    process.exit(0);
  };
  process.on('SIGINT', () => void shutdown());
  process.on('SIGTERM', () => void shutdown());
}

main().catch((error) => {
  logger.fatal({ err: error }, 'Audit service stopped');
  process.exitCode = 1;
});
