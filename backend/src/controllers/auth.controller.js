const { readEnv } = require('../config/env');
const { AppError } = require('../errors/app-error');
const User = require('../models/user.model');
const Tenant = require('../models/tenant.model');
const authService = require('../services/auth.service');

function refreshCookieOptions() {
  const env = readEnv();
  return {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/api/v1/auth',
    maxAge: env.JWT_REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000
  };
}

function setRefreshCookie(res, token) { res.cookie('refreshToken', token, refreshCookieOptions()); }

async function register(req, res) {
  try {
    const result = await authService.registerCompany(req.body);
    setRefreshCookie(res, result.refreshToken);
    res.status(201).json({ data: { tenant: result.tenant, user: result.user, accessToken: result.accessToken } });
  } catch (error) {
    if (error?.code === 11000) throw new AppError(409, 'TENANT_ALREADY_EXISTS', 'That tenant slug is already in use.');
    throw error;
  }
}

async function login(req, res) {
  const result = await authService.login(req.body, req.ip);
  setRefreshCookie(res, result.refreshToken);
  res.status(200).json({ data: { tenant: result.tenant, user: result.user, accessToken: result.accessToken } });
}

async function refresh(req, res) {
  const token = req.cookies?.refreshToken || req.body?.refreshToken;
  const result = await authService.rotateRefreshToken(token);
  setRefreshCookie(res, result.refreshToken);
  res.status(200).json({ data: { user: result.user, accessToken: result.accessToken } });
}

async function logout(req, res) {
  const token = req.cookies?.refreshToken || req.body?.refreshToken;
  await authService.logout(token);
  res.clearCookie('refreshToken', { ...refreshCookieOptions(), maxAge: undefined });
  res.status(200).json({ data: { message: 'Logged out.' } });
}

async function me(req, res) {
  const [user, tenant] = await Promise.all([User.findById(req.auth.userId), Tenant.findById(req.auth.tenantId).select('name slug')]);
  if (!user || !user.active) throw new AppError(401, 'ACCOUNT_UNAVAILABLE', 'The account is unavailable.');
  res.status(200).json({
    data: {
      id: String(user._id), name: user.name, email: user.email, role: user.role,
      tenant: tenant ? { id: String(tenant._id), name: tenant.name, slug: tenant.slug } : null
    }
  });
}

module.exports = { register, login, refresh, logout, me };
