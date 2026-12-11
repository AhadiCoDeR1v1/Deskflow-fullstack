const { createHash } = require('node:crypto');
const { redisCommand } = require('../config/redis');
const { AppError } = require('../errors/app-error');

const WINDOW_SECONDS = 60;
const MAX_ATTEMPTS = 5;

async function enforceLoginRateLimit(ipAddress, email) {
  const emailKey = createHash('sha256').update(String(email).trim().toLowerCase()).digest('hex');
  const ipKey = createHash('sha256').update(String(ipAddress || 'unknown')).digest('hex');
  const result = await redisCommand(async (redis) => {
    const keys = [`login:ip:${ipKey}`, `login:email:${emailKey}`];
    const counts = await redis.eval(`
      local counts = {}
      for i, key in ipairs(KEYS) do
        counts[i] = redis.call('INCR', key)
        if counts[i] == 1 then redis.call('EXPIRE', key, ARGV[1]) end
      end
      return counts
    `, {keys, arguments: [String(WINDOW_SECONDS)]});
    if (counts.some((count) => count > MAX_ATTEMPTS)) {
      const ttls = await Promise.all(keys.map((key) => redis.ttl(key)));
      return { blocked: true, retryAfter: Math.max(1, ...ttls) };
    }
    return { blocked: false };
  }, null, 500);

  // Authentication remains available if Redis is down; health reports the degradation.
  if (result?.blocked) {
    throw new AppError(429, 'LOGIN_RATE_LIMITED', 'Too many login attempts. Try again later.', undefined, {
      'Retry-After': String(result.retryAfter)
    });
  }
}

module.exports = { enforceLoginRateLimit, MAX_ATTEMPTS, WINDOW_SECONDS };
