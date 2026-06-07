const JobPosting = require('../models/JobPosting');
const { scoreJobForUser } = require('../utils/atsScorer');

exports.createJob = async (req, res) => {
  try {
    const job = await JobPosting.create({
      ...req.body,
      client:  req.user._id,
      company: req.user.company || req.body.company,
    });
    res.status(201).json(job);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.getMyJobs = async (req, res) => {
  try {
    const jobs = await JobPosting.find({ client: req.user._id }).sort({ createdAt: -1 });
    res.json(jobs);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.getAllJobs = async (req, res) => {
  try {
    const filter = { isActive: true };

    // ── Keyword search (text index) ──────────────────────────────────────
    const search = req.query.search?.trim();
    let sortOpt  = { createdAt: -1 };

    if (search) {
      // Use $text search first; fall back to regex if no text index hit
      filter.$text = { $search: search };
      sortOpt = { score: { $meta: 'textScore' }, createdAt: -1 };
    }

    // ── Skill filter ──────────────────────────────────────────────────────
    if (req.query.skills) {
      const skillList = req.query.skills.split(',').map(s => s.trim()).filter(Boolean);
      if (skillList.length) filter.requiredSkills = { $in: skillList.map(s => new RegExp(s, 'i')) };
    }
    if (req.query.department)      filter.department      = new RegExp(req.query.department, 'i');
    if (req.query.jobType)         filter.jobType         = req.query.jobType;
    if (req.query.experienceLevel) filter.experienceLevel = req.query.experienceLevel;

    const jobs = await JobPosting.find(
      filter,
      search ? { score: { $meta: 'textScore' } } : {}
    )
      .populate('client', 'name company')
      .sort(sortOpt);

    res.json(jobs);
  } catch (err) {
    // Fallback: if $text fails (e.g. index not yet built), retry with regex
    if (err.message?.includes('text index')) {
      try {
        const fallbackFilter = { isActive: true };
        const s = req.query.search?.trim();
        if (s) {
          const re = new RegExp(s, 'i');
          fallbackFilter.$or = [{ title: re }, { company: re }, { description: re }, { department: re }];
        }
        const jobs = await JobPosting.find(fallbackFilter)
          .populate('client', 'name company').sort({ createdAt: -1 });
        return res.json(jobs);
      } catch (e2) { return res.status(500).json({ message: e2.message }); }
    }
    res.status(500).json({ message: err.message });
  }
};

exports.getJobById = async (req, res) => {
  try {
    const job = await JobPosting.findById(req.params.id).populate('client', 'name company companyWebsite');
    if (!job) return res.status(404).json({ message: 'Job not found.' });
    res.json(job);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.updateJob = async (req, res) => {
  try {
    const job = await JobPosting.findOne({ _id: req.params.id, client: req.user._id });
    if (!job) return res.status(404).json({ message: 'Job not found.' });
    Object.assign(job, req.body);
    await job.save();
    res.json(job);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.deleteJob = async (req, res) => {
  try {
    const job = await JobPosting.findOne({ _id: req.params.id, client: req.user._id });
    if (!job) return res.status(404).json({ message: 'Job not found.' });
    await job.deleteOne();
    res.json({ message: 'Job deleted.' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.atsMatchJobs = async (req, res) => {
  try {
    const userSkills = req.user.skills || [];
    if (!userSkills.length)
      return res.status(400).json({ message: 'Add skills to your profile to use Smart Match.' });

    const jobs = await JobPosting.find({ isActive: true }).populate('client', 'name company').lean();
    if (!jobs.length) return res.json([]);

    const ranked = jobs
      .map(job => {
        const { score, reason } = scoreJobForUser(req.user, job);
        return { ...job, atsScore: score, atsReason: reason };
      })
      .sort((a, b) => b.atsScore - a.atsScore);

    res.json(ranked);
  } catch (err) { res.status(500).json({ message: err.message }); }
};