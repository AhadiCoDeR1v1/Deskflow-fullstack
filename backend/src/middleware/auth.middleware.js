const jwt = require('jsonwebtoken');
const { readEnv } = require('../config/env');
const { withTenant } = require('../tenancy/context');
const { AppError } = require('../errors/app-error');

function requireAuth(req, res, next) {
  const header = req.get('authorization') || '';
  const match = /^Bearer\s+(.+)$/i.exec(header);
  if (!match) return next(new AppError(401, 'AUTH_REQUIRED', 'A bearer access token is required.'));

  try {
    const env = readEnv();
    const claims = jwt.verify(match[1], env.JWT_ACCESS_SECRET, {
      algorithms: ['HS256'], issuer: 'deskflow-api', audience: 'deskflow-client'
    });
    if (!claims.sub || !claims.tenantId || !claims.role) {
      throw new Error('Required token claims are missing');
    }
    req.auth = {
      userId: String(claims.sub),
      tenantId: String(claims.tenantId),
      role: claims.role,
      email: claims.email
    };
    return withTenant(req.auth.tenantId, () => next());
  } catch (error) {
    if (error instanceof AppError) return next(error);
    return next(new AppError(401, 'INVALID_TOKEN', 'The access token is invalid or expired.'));
  }
}

function authorize(...roles) {
  return (req, res, next) => {
    if (!req.auth) return next(new AppError(401, 'AUTH_REQUIRED', 'Authentication is required.'));
    if (!roles.includes(req.auth.role)) {
      return next(new AppError(403, 'FORBIDDEN', 'Your role cannot perform this action.'));
    }
    next();
  };
}

module.exports = { requireAuth, authorize };
