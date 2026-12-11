const mongoose = require('mongoose');

const tenantSchema = new mongoose.Schema({
  tenantId: { type: mongoose.Schema.Types.ObjectId, default: function () { return this._id; }, immutable: true },
  name: { type: String, required: true, trim: true },
  slug: { type: String, required: true, lowercase: true, trim: true, unique: true },
  nextTicketNumber: { type: Number, default: 1, min: 1 }
}, { timestamps: true });

module.exports = mongoose.models.Tenant || mongoose.model('Tenant', tenantSchema);
