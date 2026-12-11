require('dotenv').config();

const API_URL = process.env.API_URL || 'http://localhost:4000';
const password = process.env.SEED_PASSWORD || 'DemoPass123!';

async function request(path, { method = 'GET', token, body } = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {})
    },
    ...(body ? { body: JSON.stringify(body) } : {})
  });
  const text = await response.text();
  let data;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { status: response.status, data };
}

async function login(tenantSlug, email) {
  const result = await request('/api/v1/auth/login', { method: 'POST', body: { tenantSlug, email, password } });
  if (result.status !== 200 || !result.data?.data?.accessToken) {
    throw new Error(`Login failed for ${tenantSlug}/${email}: HTTP ${result.status}`);
  }
  return result.data.data.accessToken;
}

async function main() {
  const acmeCustomerToken = await login('acme', 'customer1@acme.test');
  const globexAdminToken = await login('globex', 'admin@globex.test');
  const created = await request('/api/v1/tickets', {
    method: 'POST', token: acmeCustomerToken,
    body: { title: 'Tenant boundary check', description: 'A disposable ticket created for tenant isolation verification.', priority: 'low' }
  });
  if (created.status !== 201) throw new Error(`Acme test ticket creation failed: HTTP ${created.status}`);
  const ticketId = created.data.data._id;

  const attempts = [
    ['read', await request(`/api/v1/tickets/${ticketId}`, { token: globexAdminToken })],
    ['update', await request(`/api/v1/tickets/${ticketId}`, { method: 'PATCH', token: globexAdminToken, body: { status: 'in_progress' } })],
    ['delete', await request(`/api/v1/tickets/${ticketId}`, { method: 'DELETE', token: globexAdminToken })]
  ];
  for (const [operation, result] of attempts) {
    console.log(`${operation}: HTTP ${result.status}`);
    if (result.status !== 404) throw new Error(`Expected 404 for cross-tenant ${operation}; received ${result.status}`);
  }

  const ownerRead = await request(`/api/v1/tickets/${ticketId}`, { token: acmeCustomerToken });
  console.log(`owner read after cross-tenant attempts: HTTP ${ownerRead.status}`);
  if (ownerRead.status !== 200) throw new Error('Acme owner could not read their own ticket after isolation checks');
  console.log('Tenant isolation passed for read, update, and delete.');
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
