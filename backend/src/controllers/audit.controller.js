const AuditLog = require('../models/audit-log.model');

async function listAuditLogs(req, res) {
  const { page, limit, type } = req.validatedQuery;
  const filter = type ? { type } : {};
  const [logs, total] = await Promise.all([
    AuditLog.find(filter).sort({ occurredAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    AuditLog.countDocuments(filter)
  ]);
  res.json({ data: logs, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
}

module.exports = { listAuditLogs };
