const { createClient } = require('redis');
const { logger } = require('./logger');

let client;
let lastFailure = null;

function getRedisClient() {
  if (!client) throw new Error('Redis client has not been configured');
  return client;
}

function configureRedis(url) {
  if (client) return client;
  client = createClient({
    url,
    disableOfflineQueue: true,
    socket: {
      connectTimeout: 1000,
      reconnectStrategy(retries) {
        // The client reconnects in the background after a service restart.
        return Math.min(retries * 250, 1000);
      }
    }
  });
  client.on('ready', () => {
    lastFailure = null;
    logger.info('Redis ready');
  });
  client.on('error', (error) => {
    lastFailure = error.message;
    logger.warn({ err: error }, 'Redis unavailable; requests will bypass Redis features');
  });
  client.on('reconnecting', () => logger.warn('Redis reconnecting'));
  return client;
}

async function connectRedis() {
  try {
    const redis = getRedisClient();
    if (!redis.isOpen) await redis.connect();
    return true;
  } catch (error) {
    lastFailure = error.message;
    logger.warn({ err: error }, 'Redis initial connection failed; continuing without Redis');
    return false;
  }
}

function withTimeout(promise, ms, fallback) {
  let timer;
  return Promise.race([
    promise,
    new Promise((resolve) => { timer = setTimeout(() => resolve(fallback), ms); })
  ]).finally(() => clearTimeout(timer));
}

async function redisCommand(work, fallback = null, timeoutMs = 350) {
  if (!client || !client.isReady) return fallback;
  try {
    return await withTimeout(Promise.resolve().then(() => work(client)), timeoutMs, fallback);
  } catch (error) {
    lastFailure = error.message;
    return fallback;
  }
}

async function redisHealth() {
  if (!client || !client.isReady) return { status: 'degraded', detail: lastFailure || 'not connected' };
  const response = await redisCommand((redis) => redis.ping(), null, 500);
  return response === 'PONG' ? { status: 'ok' } : { status: 'degraded', detail: lastFailure || 'ping timed out' };
}

async function closeRedis() {
  if (client?.isOpen) await client.quit().catch(() => client.disconnect());
}

module.exports = { configureRedis, connectRedis, redisCommand, redisHealth, closeRedis, getRedisClient };
