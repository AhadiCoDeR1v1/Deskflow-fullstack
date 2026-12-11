const express = require('express');
const mongoose = require('mongoose');
const { redisHealth } = require('../config/redis');
const { kafkaHealth } = require('../config/kafka');

const router = express.Router();

router.get('/live', (req, res) => {
  res.status(200).json({ status: 'live', timestamp: new Date().toISOString() });
});

router.get('/ready', async (req, res) => {
  const mongo = mongoose.connection.readyState === 1
    ? { status: 'ok' }
    : { status: 'down', detail: `mongoose state ${mongoose.connection.readyState}` };
  const [redis, kafka] = await Promise.all([redisHealth(), kafkaHealth()]);
  const dependencies = { mongo, redis, kafka };
  const mongoDown = mongo.status !== 'ok';
  const degraded = redis.status !== 'ok' || kafka.status !== 'ok';
  const status = mongoDown ? 'down' : degraded ? 'degraded' : 'ready';

  res.status(mongoDown ? 503 : 200).json({
    status,
    dependencies,
    timestamp: new Date().toISOString(),
    correlationId: req.id || null
  });
});

module.exports = router;
