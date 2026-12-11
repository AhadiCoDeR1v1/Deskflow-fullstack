const { Kafka, logLevel } = require('kafkajs');
const { logger } = require('./logger');

let kafka;
let producer;
let admin;
let ready = false;
let reconnectTimer;
let lastFailure = null;

function configureKafka(brokers) {
  if (kafka) return kafka;
  kafka = new Kafka({
    clientId: 'deskflow-api',
    brokers: brokers.split(',').map((broker) => broker.trim()).filter(Boolean),
    connectionTimeout: 1500,
    requestTimeout: 2000,
    retry: { initialRetryTime: 250, retries: 2 },
    logLevel: logLevel.NOTHING
  });
  producer = kafka.producer({ allowAutoTopicCreation: false, idempotent: true });
  admin = kafka.admin();
  return kafka;
}

async function connectKafka() {
  if (!kafka || ready) return ready;
  try {
    await Promise.all([producer.connect(), admin.connect()]);
    await admin.createTopics({
      waitForLeaders: true,
      topics: [
        { topic: 'ticket.events', numPartitions: 3, replicationFactor: 1 },
        { topic: 'ticket.events.dlq', numPartitions: 3, replicationFactor: 1 }
      ]
    });
    ready = true;
    lastFailure = null;
    logger.info('Kafka producer and event topics ready');
    return true;
  } catch (error) {
    ready = false;
    lastFailure = error.message;
    logger.warn({ err: error }, 'Kafka unavailable; API writes will continue without event publishing');
    await Promise.allSettled([producer?.disconnect(), admin?.disconnect()]);
    return false;
  }
}

function startKafkaReconnect() {
  if (reconnectTimer) return;
  reconnectTimer = setInterval(() => {
    if (!ready) void connectKafka();
  }, 5000);
  reconnectTimer.unref?.();
}

async function sendKafkaMessage(topic, key, value, timeoutMs = 2000) {
  if (!ready) return false;
  let timer;
  try {
    return await Promise.race([
      producer.send({
        topic,
        acks: -1,
        timeout: timeoutMs,
        messages: [{ key: String(key), value: JSON.stringify(value) }]
      }).then(() => true),
      new Promise((resolve) => { timer = setTimeout(() => resolve(false), timeoutMs); })
    ]);
  } catch (error) {
    lastFailure = error.message;
    ready = false;
    logger.warn({ err: error, topic }, 'Kafka publish failed; request will not be rolled back');
    return false;
  } finally {
    clearTimeout(timer);
  }
}

async function kafkaHealth() {
  if (!ready || !admin) return { status: 'degraded', detail: lastFailure || 'not connected' };
  try {
    await Promise.race([
      admin.describeCluster(),
      new Promise((_, reject) => setTimeout(() => reject(new Error('health check timed out')), 750))
    ]);
    return { status: 'ok' };
  } catch (error) {
    lastFailure = error.message;
    return { status: 'degraded', detail: error.message };
  }
}

async function disconnectKafka() {
  clearInterval(reconnectTimer);
  reconnectTimer = null;
  ready = false;
  await Promise.allSettled([producer?.disconnect(), admin?.disconnect()]);
}

function getKafkaClient() { return kafka; }
function isKafkaReady() { return ready; }

module.exports = { configureKafka, connectKafka, startKafkaReconnect, sendKafkaMessage, kafkaHealth, disconnectKafka, getKafkaClient, isKafkaReady };
