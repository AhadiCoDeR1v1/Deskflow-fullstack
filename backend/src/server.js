require('dotenv').config();

const http = require('node:http');
const { app } = require('./app');
const { readEnv } = require('./config/env');
const { logger } = require('./config/logger');
const { connectMongo, disconnectMongo } = require('./config/mongo');
const { configureRedis, connectRedis, closeRedis } = require('./config/redis');
const { configureKafka, connectKafka, startKafkaReconnect, disconnectKafka } = require('./config/kafka');
const { attachSocketServer } = require('./realtime/socket');

async function start() {
  const env = readEnv();
  await connectMongo(env.MONGODB_URI);

  // Free hosting tiers may not offer Redis or Kafka. Setting either URL to "disabled" skips it;
  // the API keeps working and /health/ready reports "degraded" for the missing dependency.
  if (env.REDIS_URL !== 'disabled') {
    configureRedis(env.REDIS_URL);
    void connectRedis();
  } else {
    logger.warn('Redis disabled by configuration; cache and login limiter are bypassed');
  }

  if (env.KAFKA_BROKERS !== 'disabled') {
    configureKafka(env.KAFKA_BROKERS);
    await connectKafka();
    startKafkaReconnect();
  } else {
    logger.warn('Kafka disabled by configuration; domain events are not published');
  }

  const server = http.createServer(app);
  attachSocketServer(server, { origin: env.CLIENT_ORIGIN.split(',').map((value) => value.trim()) });
  server.listen(env.PORT, '0.0.0.0', () => {
    logger.info({ port: env.PORT }, 'DeskFlow API listening');
  });

  const shutdown = async (signal) => {
    logger.info({ signal }, 'Shutting down DeskFlow');
    server.close(async () => {
      await Promise.allSettled([disconnectKafka(), closeRedis(), disconnectMongo()]);
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

start().catch((error) => {
  logger.fatal({ err: error }, 'DeskFlow could not start');
  process.exitCode = 1;
});
