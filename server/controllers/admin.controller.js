const User        = require('../models/User');
const Application = require('../models/Application');
const JobPosting  = require('../models/JobPosting');

// ── Dashboard stats ────────────────────────────────────────────────────────
exports.getStats = async (req, res) => {
  try {
    const [
      totalUsers, totalClients, suspendedUsers,
      totalJobs, activeJobs,
      totalApps, interviews, offers, rejections,
    ] = await Promise.all([
      User.countDocuments({ role: 'user' }),
      User.countDocuments({ role: 'client' }),
      User.countDocuments({ suspended: true }),
      JobPosting.countDocuments(),
      JobPosting.countDocuments({ isActive: true }),
      Application.countDocuments(),
      Application.countDocuments({ status: { $in: ['interview_scheduled','interview_completed'] } }),
      Application.countDocuments({ status: 'selected' }),
      Application.countDocuments({ status: 'rejected' }),
    ]);

    // Registration growth: last 7 days
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const growth = await User.aggregate([
      { $match: { createdAt: { $gte: sevenDaysAgo } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);

    // Most applied companies
    const topCompanies = await Application.aggregate([
      { $lookup: { from: 'jobpostings', localField: 'job', foreignField: '_id', as: 'jobData' } },
      { $unwind: '$jobData' },
      { $group: { _id: '$jobData.company', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
    ]);

    res.json({
      totalUsers, totalClients, suspendedUsers,
      totalJobs, activeJobs,
      totalApps, interviews, offers, rejections,
      growth, topCompanies,
    });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ── Get all users ─────────────────────────────────────────────────────────
exports.getUsers = async (req, res) => {
  try {
    const page   = Math.max(1, parseInt(req.query.page)  || 1);
    const limit  = Math.min(50, parseInt(req.query.limit) || 20);
    const skip   = (page - 1) * limit;
    const search = req.query.search?.trim();

    const filter = { role: { $ne: 'admin' } };
    if (search) {
      const re = new RegExp(search, 'i');
      filter.$or = [{ name: re }, { email: re }, { company: re }];
    }
    if (req.query.role)      filter.role      = req.query.role;
    if (req.query.suspended) filter.suspended = req.query.suspended === 'true';

    const [users, total] = await Promise.all([
      User.find(filter).select('-password -passwordHistory -notifications')
        .sort({ createdAt: -1 }).skip(skip).limit(limit),
      User.countDocuments(filter),
    ]);

    res.json({
      users,
      currentPage: page, totalPages: Math.ceil(total / limit),
      totalItems: total, hasNext: page * limit < total, hasPrevious: page > 1,
    });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ── Suspend / unsuspend user ───────────────────────────────────────────────
exports.toggleSuspend = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found.' });
    if (user.role === 'admin') return res.status(400).json({ message: 'Cannot suspend admin.' });
    user.suspended = !user.suspended;
    await user.save();
    res.json({ message: `User ${user.suspended ? 'suspended' : 'unsuspended'}.`, suspended: user.suspended });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ── Delete user ────────────────────────────────────────────────────────────
exports.deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found.' });
    if (user.role === 'admin') return res.status(400).json({ message: 'Cannot delete admin.' });
    await user.deleteOne();
    res.json({ message: 'User deleted.' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ── Application analytics ─────────────────────────────────────────────────
exports.getApplicationAnalytics = async (req, res) => {
  try {
    const statusBreakdown = await Application.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    const offerTrend = await Application.aggregate([
      { $match: { status: 'selected', createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);

    res.json({ statusBreakdown, offerTrend });
  } catch (err) { res.status(500).json({ message: err.message }); }
};