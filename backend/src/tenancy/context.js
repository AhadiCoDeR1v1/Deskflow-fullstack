const { AsyncLocalStorage } = require('node:async_hooks');

const tenantStorage = new AsyncLocalStorage();

function withTenant(tenantId, callback) {
  if (!tenantId) throw new Error('A tenant id is required to enter tenant context');
  return tenantStorage.run({ tenantId: String(tenantId) }, async () => await callback());
}

function currentTenantId() {
  return tenantStorage.getStore()?.tenantId || null;
}

module.exports = { withTenant, currentTenantId };
