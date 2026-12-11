const User = require('../models/user.model');
const { AppError } = require('../errors/app-error');

async function listUsers(req, res) {
  const { role, page, limit } = req.validatedQuery;
  const filter = role ? { role } : {};
  const [users, total] = await Promise.all([
    User.find(filter).select('name email role active createdAt').sort({ createdAt: 1 })
      .skip((page - 1) * limit).limit(limit).lean(),
    User.countDocuments(filter)
  ]);
  res.json({ data: users.map((user) => ({ id: String(user._id), name: user.name, email: user.email, role: user.role, active: user.active, createdAt: user.createdAt })), pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
}

async function updateRole(req, res) {
  const { userId } = req.params;
  const { role } = req.body;
  const user = await User.findById(userId);
  if (!user) throw new AppError(404, 'USER_NOT_FOUND', 'The user was not found in this tenant.');
  if (String(user._id) === req.auth.userId && role !== 'admin') {
    throw new AppError(409, 'CANNOT_REMOVE_OWN_ADMIN_ROLE', 'An administrator cannot remove their own admin role.');
  }
  if (user.role === 'admin' && role !== 'admin') {
    const adminCount = await User.countDocuments({ role: 'admin', active: true });
    if (adminCount <= 1) throw new AppError(409, 'LAST_ADMIN_REQUIRED', 'A tenant must keep at least one active administrator.');
  }
  user.role = role;
  await user.save();
  res.json({ data: { id: String(user._id), name: user.name, email: user.email, role: user.role, active: user.active } });
}

module.exports = { listUsers, updateRole };
