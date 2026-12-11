const { createHash } = require('node:crypto');
const { redisCommand } = require('../config/redis');

const CACHE_TTL_SECONDS = 60;

function cacheKey(tenantId, resource, query = '') {
  const digest = createHash('sha256').update(String(query)).digest('hex').slice(0, 24);
  return `deskflow:${tenantId}:${resource}:${digest}`;
}

async function getOrSet(res, key, factory) {
  const tenant = key.split(':')[1];
  const revision = await redisCommand((r) => r.get('revision:' + tenant).then(v => v || '0'));
  const versionedKey = key + ':' + revision;
  const cached = revision === null ? null : await redisCommand((r) => r.get(versionedKey));
  if (cached !== null) {
    try {
      const data = JSON.parse(cached);
      res.setHeader('X-Cache', 'HIT');
      return data;
    } catch { /* Recompute a damaged cache entry. */ }
  }
  res.setHeader('X-Cache', 'MISS');
  const value = await factory();
  if (revision !== null) await redisCommand((r) => r.setEx(versionedKey, CACHE_TTL_SECONDS, JSON.stringify(value)));
  return value;
}

async function invalidateTenantCache(tenantId) {
  await redisCommand((r) => r.incr('revision:' + tenantId));
}

module.exports = { CACHE_TTL_SECONDS, cacheKey, getOrSet, invalidateTenantCache };
