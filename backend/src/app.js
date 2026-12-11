const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const pinoHttp = require('pino-http');
const { randomUUID } = require('node:crypto');
const path = require('node:path');
const { readEnv } = require('./config/env');
const { logger } = require('./config/logger');
const healthRoutes = require('./routes/health.routes');
const { notFoundHandler, errorHandler } = require('./middleware/error-handler');

const app = express();
const env = readEnv();

app.disable('x-powered-by');
// The Next.js server calls this API on behalf of browsers and forwards the client IP in X-Forwarded-For.
// Trusting that hop keeps the per-IP login limit per user instead of per frontend server.
const trustProxy = env.TRUST_PROXY;
app.set('trust proxy', trustProxy === 'true' ? true : trustProxy === 'false' ? false
  : /^\d+$/.test(trustProxy) ? Number(trustProxy) : trustProxy);
app.use(helmet());
app.use(cors({ origin: env.CLIENT_ORIGIN.split(',').map((value) => value.trim()), credentials: true }));

app.use(pinoHttp({
  logger,
  genReqId(req, res) {
    const incoming = req.headers['x-correlation-id'];
    const id = typeof incoming === 'string' && /^[a-zA-Z0-9._:-]{1,128}$/.test(incoming)
      ? incoming
      : randomUUID();
    res.setHeader('X-Correlation-ID', id);
    return id;
  },
  customProps(req) { return { correlationId: req.id }; },
  redact: ['req.headers.authorization', 'req.headers.cookie', 'res.headers["set-cookie"]']
}));

app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.get('/', (req, res) => res.json({ service: 'DeskFlow API', apiVersion: 'v1' }));
app.use('/demo', express.static(path.join(__dirname, '..', 'public')));
app.use('/health', healthRoutes);
app.use('/api/v1', require('./routes/v1.routes'));
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = { app };
