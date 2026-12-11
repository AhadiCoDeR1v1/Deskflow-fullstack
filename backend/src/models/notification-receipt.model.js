const mongoose = require('mongoose');
const { tenantPlugin } = require('../tenancy/tenant-plugin');

const notificationReceiptSchema = new mongoose.Schema({
  eventId: { type: String, required: true },
  ticketId: { type: mongoose.Schema.Types.ObjectId, required: true },
  deliveredAt: { type: Date, default: Date.now }
}, { timestamps: true });

notificationReceiptSchema.plugin(tenantPlugin);
notificationReceiptSchema.index({ tenantId: 1, eventId: 1 }, { unique: true });

module.exports = mongoose.models.NotificationReceipt || mongoose.model('NotificationReceipt', notificationReceiptSchema);
