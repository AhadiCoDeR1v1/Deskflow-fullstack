const { currentTenantId } = require('./context');
const mongoose = require('mongoose');

const scopedQueryOperations = [
  'countDocuments',
  'deleteMany',
  'deleteOne',
  'distinct',
  'find',
  'findOne',
  'findOneAndDelete',
  'findOneAndReplace',
  'findOneAndUpdate',
  'replaceOne',
  'updateMany',
  'updateOne'
];

function tenantPlugin(schema) {
  schema.add({
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
      index: true
    }
  });

  schema.pre('validate', function enforceTenantOnSave() {
    const tenantId = currentTenantId();
    if (!tenantId) throw new Error('Tenant context is required to save tenant-owned data');
    if (this.tenantId && String(this.tenantId) !== tenantId) {
      throw new Error('A document cannot be written outside its tenant context');
    }
    this.tenantId = tenantId;
  });

  schema.pre('insertMany', function enforceTenantOnInsertMany(next, documents) {
    const tenantId = currentTenantId();
    if (!tenantId) return next(new Error('Tenant context is required to insert tenant-owned data'));
    for (const document of documents) {
      if (document.tenantId && String(document.tenantId) !== tenantId) {
        return next(new Error('A document cannot be inserted outside its tenant context'));
      }
      document.tenantId = tenantId;
    }
    next();
  });

  for (const operation of scopedQueryOperations) {
    schema.pre(operation, function scopeQueryToTenant() {
      if (this.getOptions().skipTenantScope === true) return;
      const tenantId = currentTenantId();
      if (!tenantId) throw new Error(`Tenant context is required for ${operation}`);
      this.setQuery({ ...this.getQuery(), tenantId });
      if (['findOneAndUpdate', 'findOneAndReplace', 'replaceOne', 'updateMany', 'updateOne'].includes(operation)) {
        const update = this.getUpdate();
        if (update) {
          delete update.tenantId;
          if (update.$set) delete update.$set.tenantId;
          if (update.$setOnInsert) delete update.$setOnInsert.tenantId;
          this.setUpdate(update);
        }
      }
    });
  }

  schema.pre('aggregate', function scopeAggregateToTenant() {
    const tenantId = currentTenantId();
    if (!tenantId) throw new Error('Tenant context is required for aggregate queries');
    this.pipeline().unshift({ $match: { tenantId: new mongoose.Types.ObjectId(tenantId) } });
  });
}

module.exports = { tenantPlugin };
