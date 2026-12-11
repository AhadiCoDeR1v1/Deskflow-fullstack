const mongoose = require('mongoose');
const { tenantPlugin } = require('../tenancy/tenant-plugin');

const ticketSchema = new mongoose.Schema({
  ticketNumber: { type: Number, required: true },
  title: { type: String, required: true, trim: true, maxlength: 160 },
  description: { type: String, required: true, trim: true, maxlength: 10000 },
  priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium', required: true },
  status: { type: String, enum: ['open', 'in_progress', 'resolved', 'closed'], default: 'open', required: true },
  assigneeId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  createdById: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  closedAt: { type: Date, default: null }
}, { timestamps: true });

ticketSchema.plugin(tenantPlugin);
ticketSchema.index({ tenantId: 1, ticketNumber: 1 }, { unique: true });
ticketSchema.index({ tenantId: 1, status: 1, createdAt: -1 });
ticketSchema.index({ tenantId: 1, priority: 1, assigneeId: 1 });

module.exports = mongoose.models.Ticket || mongoose.model('Ticket', ticketSchema);
