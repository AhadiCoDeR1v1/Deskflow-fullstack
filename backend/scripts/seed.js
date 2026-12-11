require('dotenv').config();

const { readEnv } = require('../src/config/env');
const { logger } = require('../src/config/logger');
const { connectMongo, disconnectMongo } = require('../src/config/mongo');
const { withTenant } = require('../src/tenancy/context');
const Tenant = require('../src/models/tenant.model');
const User = require('../src/models/user.model');
const Ticket = require('../src/models/ticket.model');
const Comment = require('../src/models/comment.model');
const RefreshToken = require('../src/models/refresh-token.model');
const AuditLog = require('../src/models/audit-log.model');
const NotificationReceipt = require('../src/models/notification-receipt.model');

const specifications = [
  { slug: 'acme', name: 'Acme', emailDomain: 'acme.test' },
  { slug: 'globex', name: 'Globex', emailDomain: 'globex.test' }
];

async function seedTenant(spec, passwordHash) {
  const tenantObjectId = new (require('mongoose').Types.ObjectId)();
  const tenant = await Tenant.findOneAndUpdate(
    { slug: spec.slug },
    { $set: { name: spec.name }, $setOnInsert: { _id: tenantObjectId, tenantId: tenantObjectId, nextTicketNumber: 1 } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );

  await withTenant(tenant._id, async () => {
    await Promise.all([
      Comment.deleteMany({}), RefreshToken.deleteMany({}), AuditLog.deleteMany({}),
      NotificationReceipt.deleteMany({}), Ticket.deleteMany({}), User.deleteMany({})
    ]);

    const [admin, agent1, agent2, customer1, customer2] = await User.create([
      { name: `${spec.name} Admin`, email: `admin@${spec.emailDomain}`, passwordHash, role: 'admin' },
      { name: `${spec.name} Agent One`, email: `agent1@${spec.emailDomain}`, passwordHash, role: 'agent' },
      { name: `${spec.name} Agent Two`, email: `agent2@${spec.emailDomain}`, passwordHash, role: 'agent' },
      { name: `${spec.name} Customer One`, email: `customer1@${spec.emailDomain}`, passwordHash, role: 'customer' },
      { name: `${spec.name} Customer Two`, email: `customer2@${spec.emailDomain}`, passwordHash, role: 'customer' }
    ]);

    const records = [
      { title: 'Cannot sign in to the portal', status: 'open', priority: 'high', createdById: customer1._id, assigneeId: agent1._id },
      { title: 'Invoice needs correction', status: 'in_progress', priority: 'medium', createdById: customer2._id, assigneeId: agent2._id },
      { title: 'Update account contact details', status: 'resolved', priority: 'low', createdById: customer1._id, assigneeId: agent1._id },
      { title: 'Export report is incomplete', status: 'open', priority: 'medium', createdById: customer2._id, assigneeId: agent2._id },
      { title: 'Request for product information', status: 'closed', priority: 'low', createdById: customer1._id, assigneeId: agent1._id }
    ];
    const tickets = await Ticket.create(records.map((record, index) => ({
      ...record,
      ticketNumber: index + 1,
      description: `${record.title}. Seeded demonstration ticket for ${spec.name}.`
    })));
    await Comment.create({ ticketId: tickets[0]._id, authorId: agent1._id, body: 'I am investigating this issue.' });
    await Tenant.updateOne({ _id: tenant._id }, { $set: { nextTicketNumber: tickets.length + 1 } });
    logger.info({ tenant: spec.slug, users: 5, tickets: tickets.length }, 'Tenant seed complete');
  });

  return { tenant: spec.slug, administrator: `admin@${spec.emailDomain}` };
}

async function main() {
  const env = readEnv();
  await connectMongo(env.MONGODB_URI);
  const password = process.env.SEED_PASSWORD || 'DemoPass123!';
  const passwordHash = await User.hashPassword(password);
  const summaries = [];
  for (const spec of specifications) summaries.push(await seedTenant(spec, passwordHash));
  logger.info({ tenants: summaries }, 'Seed finished; use this password only in the local demo');
  await disconnectMongo();
}

main().catch(async (error) => {
  logger.fatal({ err: error }, 'Seed failed');
  await disconnectMongo();
  process.exitCode = 1;
});
