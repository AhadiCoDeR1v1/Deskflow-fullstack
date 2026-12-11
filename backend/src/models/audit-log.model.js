const mongoose = require('mongoose');
const { tenantPlugin } = require('../tenancy/tenant-plugin');

const auditLogSchema = new mongoose.Schema({
  eventId: { type: String, required: true },
  type: { type: String, required: true },
  ticketId: { type: mongoose.Schema.Types.ObjectId, required: true },
  occurredAt: { type: Date, required: true },
  payload: { type: mongoose.Schema.Types.Mixed, required: true }
}, { timestamps: true, collection: 'auditLogs' });

auditLogSchema.plugin(tenantPlugin);
auditLogSchema.index({ tenantId: 1, eventId: 1 }, { unique: true });
auditLogSchema.index({ tenantId: 1, occurredAt: -1 });

module.exports = mongoose.models.AuditLog || mongoose.model('AuditLog', auditLogSchema);
