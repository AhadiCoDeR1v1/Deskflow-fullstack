const mongoose = require('mongoose');
const { tenantPlugin } = require('../tenancy/tenant-plugin');

const commentSchema = new mongoose.Schema({
  ticketId: { type: mongoose.Schema.Types.ObjectId, ref: 'Ticket', required: true, index: true },
  authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  body: { type: String, required: true, trim: true, maxlength: 5000 }
}, { timestamps: true });

commentSchema.plugin(tenantPlugin);
commentSchema.index({ tenantId: 1, ticketId: 1, createdAt: 1 });

module.exports = mongoose.models.Comment || mongoose.model('Comment', commentSchema);
