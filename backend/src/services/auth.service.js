const { randomBytes, createHash } = require('node:crypto');
const jwt = require('jsonwebtoken');
const Tenant = require('../models/tenant.model');
const User = require('../models/user.model');
const RefreshToken = require('../models/refresh-token.model');
const { withTenant } = require('../tenancy/context');
const { readEnv } = require('../config/env');
const { AppError } = require('../errors/app-error');
const { enforceLoginRateLimit } = require('./login-rate-limit.service');

function slugify(value) {
  return value.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
}

function toSafeUser(user) {
  return { id: String(user._id), name: user.name, email: user.email, role: user.role };
}

function issueAccessToken(user, tenantId) {
  const env = readEnv();
  return jwt.sign({
    tenantId: String(tenantId),
    role: user.role,
    email: user.email
  }, env.JWT_ACCESS_SECRET, {
    algorithm: 'HS256',
    subject: String(user._id),
    expiresIn: env.JWT_ACCESS_TTL,
    issuer: 'deskflow-api',
    audience: 'deskflow-client'
  });
}

function hashRefreshToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

async function newRefreshSession(user, tenantId) {
  const env = readEnv();
  const token = randomBytes(48).toString('base64url');
  const expiresAt = new Date(Date.now() + env.JWT_REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000);
  await withTenant(tenantId, () => RefreshToken.create({
    userId: user._id,
    tokenHash: hashRefreshToken(token),
    expiresAt
  }));
  return token;
}

async function registerCompany(input) {
  const slug = input.tenantSlug || slugify(input.companyName);
  if (!slug) throw new AppError(400, 'INVALID_TENANT_SLUG', 'The company name cannot form a valid tenant slug.');
  const tenant = await Tenant.create({ name: input.companyName, slug });
  const user = await withTenant(tenant._id, async () => {
    const passwordHash = await User.hashPassword(input.password);
    return User.create({ name: input.adminName, email: input.email, passwordHash, role: 'admin' });
  });
  const [accessToken, refreshToken] = await Promise.all([
    Promise.resolve(issueAccessToken(user, tenant._id)),
    newRefreshSession(user, tenant._id)
  ]);
  return { tenant: { id: String(tenant._id), name: tenant.name, slug: tenant.slug }, user: toSafeUser(user), accessToken, refreshToken };
}

async function login(input, ipAddress) {
  await enforceLoginRateLimit(ipAddress, input.email);
  const tenant = await Tenant.findOne({ slug: input.tenantSlug });
  if (!tenant) throw new AppError(401, 'INVALID_CREDENTIALS', 'The tenant slug, email, or password is incorrect.');

  const user = await withTenant(tenant._id, () => User.findOne({ email: input.email, active: true }).select('+passwordHash'));
  if (!user || !(await user.verifyPassword(input.password))) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'The tenant slug, email, or password is incorrect.');
  }

  const [accessToken, refreshToken] = await Promise.all([
    Promise.resolve(issueAccessToken(user, tenant._id)),
    newRefreshSession(user, tenant._id)
  ]);
  return { tenant: { id: String(tenant._id), name: tenant.name, slug: tenant.slug }, user: toSafeUser(user), accessToken, refreshToken };
}

async function rotateRefreshToken(rawToken) {
  if (!rawToken || typeof rawToken !== 'string') {
    throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'A valid refresh token is required.');
  }
  const oldHash = hashRefreshToken(rawToken);
  const session = await RefreshToken.findOne({ tokenHash: oldHash })
    .select('+tokenHash')
    .setOptions({ skipTenantScope: true });
  if (!session || session.revokedAt || session.expiresAt <= new Date()) {
    throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'The refresh token is invalid, expired, or already used.');
  }

  const claimed = await RefreshToken.findOneAndUpdate(
    { _id: session._id, tokenHash: oldHash, revokedAt: null, expiresAt: { $gt: new Date() } },
    { $set: { revokedAt: new Date() } },
    { new: true }
  ).setOptions({ skipTenantScope: true });
  if (!claimed) throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'The refresh token was already used.');

  return withTenant(session.tenantId, async () => {
    const user = await User.findOne({ _id: session.userId, active: true });
    if (!user) throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'The account is unavailable.');
    const refreshToken = await newRefreshSession(user, session.tenantId);
    await RefreshToken.updateOne(
      { _id: session._id },
      { $set: { replacedByHash: hashRefreshToken(refreshToken) } }
    ).setOptions({ skipTenantScope: true });
    return { user: toSafeUser(user), accessToken: issueAccessToken(user, session.tenantId), refreshToken };
  });
}

async function logout(rawToken) {
  if (!rawToken) return false;
  await RefreshToken.findOneAndUpdate(
    { tokenHash: hashRefreshToken(rawToken), revokedAt: null },
    { $set: { revokedAt: new Date() } }
  ).setOptions({ skipTenantScope: true });
  return true;
}

module.exports = { registerCompany, login, rotateRefreshToken, logout, issueAccessToken, toSafeUser, hashRefreshToken };
