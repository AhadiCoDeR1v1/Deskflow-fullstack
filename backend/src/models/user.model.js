const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { tenantPlugin } = require('../tenancy/tenant-plugin');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, required: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['admin', 'agent', 'customer'], required: true, default: 'customer' },
  active: { type: Boolean, default: true }
}, { timestamps: true });

userSchema.plugin(tenantPlugin);
userSchema.index({ tenantId: 1, email: 1 }, { unique: true });
userSchema.methods.verifyPassword = function verifyPassword(password) {
  return bcrypt.compare(password, this.passwordHash);
};
userSchema.statics.hashPassword = function hashPassword(password) {
  return bcrypt.hash(password, 12);
};

module.exports = mongoose.models.User || mongoose.model('User', userSchema);
