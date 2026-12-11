require('dotenv').config();

const { Kafka, logLevel } = require('kafkajs');
const { readEnv } = require('../src/config/env');
const { logger } = require('../src/config/logger');
const { connectMongo, disconnectMongo } = require('../src/config/mongo');
const { withTenant } = require('../src/tenancy/context');
const Ticket = require('../src/models/ticket.model');
const NotificationReceipt = require('../src/models/notification-receipt.model');

require('../src/models/user.model');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function deliverOnce(event) {
  if (!['ticket.created', 'ticket.updated', 'ticket.status_changed', 'comment.added'].includes(event.type)) {
    return { skipped: true };
  }
  return withTenant(event.tenantId, async () => {
    const prior = await NotificationReceipt.findOne({ eventId: event.eventId });
    if (prior) return { duplicate: true };
    if (process.env.FAIL_NOTIFY === 'true') throw new Error('FAIL_NOTIFY is enabled for the demonstration');

    const ticket = await Ticket.findById(event.ticketId).populate('createdById', 'email name');
    if (!ticket) throw new Error('The ticket for this event no longer exists');
    try {
      await NotificationReceipt.create({ eventId: event.eventId, ticketId: event.ticketId });
    } catch (error) {
      if (error.code === 11000) return { duplicate: true };
      throw error;
    }
    logger.info({ eventId: event.eventId, to: ticket.createdById?.email, ticketId: event.ticketId }, 'Email notification sent');
    return { duplicate: false };
  });
}

async function main() {
  const env = readEnv();
  await connectMongo(env.MONGODB_URI);
  const kafka = new Kafka({
    clientId: 'deskflow-notification-service',
    brokers: env.KAFKA_BROKERS.split(',').map((value) => value.trim()),
    connectionTimeout: 2000,
    retry: { initialRetryTime: 250, retries: 5 },
    logLevel: logLevel.NOTHING
  });
  const consumer = kafka.consumer({ groupId: 'notification-service' });
  const producer = kafka.producer({ allowAutoTopicCreation: false, idempotent: true });
  await Promise.all([consumer.connect(), producer.connect()]);
  await consumer.subscribe({ topic: 'ticket.events', fromBeginning: true });
  logger.info('Notification consumer subscribed to ticket.events');

  await consumer.run({
    eachMessage: async ({ topic, partition, message }) => {
      const event = JSON.parse(message.value.toString());
      for (let attempt = 1; attempt <= 4; attempt += 1) {
        try {
          const result = await deliverOnce(event);
          logger.info({ eventId: event.eventId, duplicate: result.duplicate || false, skipped: result.skipped || false, attempt }, 'Notification event processed');
          return;
        } catch (error) {
          logger.warn({ eventId: event.eventId, attempt, err: error }, 'Notification attempt failed');
          if (attempt < 4) await sleep(250 * (2 ** (attempt - 1)));
        }
      }
      await producer.send({
        topic: 'ticket.events.dlq',
        acks: -1,
        messages: [{ key: String(event.ticketId), value: JSON.stringify({ ...event, failure: 'notification attempts exhausted', failedAt: new Date().toISOString() }) }]
      });
      logger.error({ eventId: event.eventId, topic, partition }, 'Notification moved to ticket.events.dlq');
    }
  });

  const shutdown = async () => {
    await Promise.allSettled([consumer.disconnect(), producer.disconnect(), disconnectMongo()]);
    process.exit(0);
  };
  process.on('SIGINT', () => void shutdown());
  process.on('SIGTERM', () => void shutdown());
}

main().catch((error) => {
  logger.fatal({ err: error }, 'Notification service stopped');
  process.exitCode = 1;
});
