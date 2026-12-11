// Public pricing catalogue served by GET /api/v1/plans.
// Kept in code (not in a tenant collection) because plans are global and identical for every visitor.
const plans = [
  {
    id: 'free',
    name: 'Free',
    priceMonthly: 0,
    currency: 'USD',
    description: 'For small teams trying DeskFlow.',
    limits: { agents: 2, ticketsPerMonth: 100 },
    features: ['2 agents', '100 tickets per month', 'Email notifications', 'Community support'],
    highlighted: false
  },
  {
    id: 'pro',
    name: 'Pro',
    priceMonthly: 29,
    currency: 'USD',
    description: 'For growing support teams.',
    limits: { agents: 15, ticketsPerMonth: 5000 },
    features: ['15 agents', '5,000 tickets per month', 'Live ticket updates', 'Audit log', 'Priority email support'],
    highlighted: true
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    priceMonthly: 99,
    currency: 'USD',
    description: 'For organisations with advanced needs.',
    limits: { agents: null, ticketsPerMonth: null },
    features: ['Unlimited agents', 'Unlimited tickets', 'SSO and role management', 'Dedicated success manager', '99.9% uptime SLA'],
    highlighted: false
  }
];

module.exports = { plans };
