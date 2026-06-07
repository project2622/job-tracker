const Application = require('../models/Application');
const JobPosting  = require('../models/JobPosting');
const { scoreApplicant } = require('../utils/atsScorer');
const { pushNotification } = require('./auth.controller');
const { uploadBuffer, deleteFile } = require('../utils/cloudinary');
const { sendStatusUpdateEmail } = require('../utils/emailService');

// ── 1. Apply to job (with Cloudinary resume upload) ───────────────────────
exports.applyToJob = async (req, res) => {
  try {
    const { jobId, coverLetter, resumeSummary } = req.body;
    const job = await JobPosting.findById(jobId);
    if (!job || !job.isActive) return res.status(404).json({ message: 'Job not found or closed.' });

    const existing = await Application.findOne({ job: jobId, applicant: req.user._id });
    if (existing) return res.status(400).json({ message: 'You have already applied to this job.' });

    let resumeFile = null;
    let resumePublicId = null;

    if (req.file) {
      const { url, publicId } = await uploadBuffer(req.file.buffer, 'resumes', {
        resource_type: 'raw',
        format: req.file.originalname.split('.').pop(),
      });
      resumeFile = url;
      resumePublicId = publicId;
    }

    const app = await Application.create({
      job: jobId,
      applicant: req.user._id,
      coverLetter,
      resumeSummary,
      resumeFile,
      resumePublicId,
      statusHistory: [{ status: 'applied', note: 'Application submitted' }],
    });
    await app.populate('job', 'title company department');

    // Notify recruiter (real-time via socket if available)
    const io = req.app.get('io');
    await pushNotification(
      job.client,
      `New application received for "${job.title}" from ${req.user.name}`,
      'application_received',
      `/client/job/${job._id}`,
      io
    );

    res.status(201).json(app);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ── 2. Get my applications (with pagination) ──────────────────────────────
exports.getMyApplications = async (req, res) => {
  try {
    const page  = Math.max(1, parseInt(req.query.page)  || 1);
    const limit = Math.min(50, parseInt(req.query.limit) || 10);
    const skip  = (page - 1) * limit;

    const filter = { applicant: req.user._id };
    if (req.query.status) filter.status = req.query.status;

    const [apps, total] = await Promise.all([
      Application.find(filter)
        .populate('job', 'title company department location jobType requiredSkills')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Application.countDocuments(filter),
    ]);

    res.json({
      applications: apps,
      currentPage:  page,
      totalPages:   Math.ceil(total / limit),
      totalItems:   total,
      hasNext:      page * limit < total,
      hasPrevious:  page > 1,
    });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ── 3. Get job applications for a client (with pagination + auto-score) ───
exports.getJobApplications = async (req, res) => {
  try {
    const page  = Math.max(1, parseInt(req.query.page)  || 1);
    const limit = Math.min(50, parseInt(req.query.limit) || 10);
    const skip  = (page - 1) * limit;

    const job = await JobPosting.findOne({ _id: req.params.jobId, client: req.user._id });
    if (!job) return res.status(404).json({ message: 'Job not found.' });

    const filterQ = { job: req.params.jobId };
    if (req.query.status) filterQ.status = req.query.status;

    const allApps = await Application.find(filterQ)
      .populate('applicant', 'name email skills resumeHeadline experienceLevel avatar')
      .sort({ createdAt: 1 });

    // Auto-score unscored/stale apps
    const toSave = [];
    for (const app of allApps) {
      if (app.applicant) {
        const result = scoreApplicant(app.applicant, job, app.resumeSummary || '', app.coverLetter || '');
        if (app.atsScore !== result.score || !app.atsScore) {
          app.atsScore    = result.score;
          app.atsAnalysis = JSON.stringify(result);
          app.aiScore     = result.score;
          app.aiAnalysis  = JSON.stringify(result);
          toSave.push(app.save());
        }
      }
    }
    if (toSave.length) await Promise.all(toSave);

    // Sort by atsScore desc, then paginate
    allApps.sort((a, b) => (b.atsScore || 0) - (a.atsScore || 0));
    const total    = allApps.length;
    const paginated= allApps.slice(skip, skip + limit);

    res.json({
      applications: paginated,
      currentPage:  page,
      totalPages:   Math.ceil(total / limit),
      totalItems:   total,
      hasNext:      page * limit < total,
      hasPrevious:  page > 1,
    });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ── 4. Update application status ──────────────────────────────────────────
exports.updateStatus = async (req, res) => {
  try {
    const { status, note, interviewDate, interviewNote } = req.body;
    const app = await Application.findById(req.params.id)
      .populate('job', 'title company client')
      .populate('applicant', 'name email');

    if (!app) return res.status(404).json({ message: 'Application not found.' });
    if (String(app.job.client) !== String(req.user._id))
      return res.status(403).json({ message: 'Not authorized.' });

    const previousStatus = app.status;

    // Only process if status actually changed
    if (previousStatus === status)
      return res.json({ ...app.toObject(), emailSent: false, emailMessage: 'Status unchanged.' });

    app.status = status;
    app.statusHistory.push({ status, note: note || '' });

    if (status === 'interview_scheduled') {
      if (!interviewDate) return res.status(400).json({ message: 'Interview date is required.' });
      app.interviewDate = new Date(interviewDate);
      app.interviewNote = interviewNote || '';
    }

    await app.save();

    // Real-time notification via socket
    const io = req.app.get('io');
    const STATUS_LABELS = {
      shortlisted: 'Shortlisted 🌟', interview_scheduled: 'Interview Scheduled 📅',
      interview_completed: 'Interview Completed 🤝', selected: 'Selected 🎉',
      rejected: 'Not selected for this role',
    };
    await pushNotification(
      app.applicant._id,
      `Your application for "${app.job.title}" at ${app.job.company} has been updated: ${STATUS_LABELS[status] || status}`,
      'status_changed', '/user/tracker', io
    );

    // Send email notification
    const emailResult = await sendStatusUpdateEmail({
      toEmail: app.applicant.email,
      userName: app.applicant.name,
      jobTitle: app.job.title,
      company: app.job.company,
      previousStatus,
      newStatus: status,
    });

    res.json({
      ...app.toObject(),
      emailSent: emailResult.sent,
      emailMessage: emailResult.sent
        ? 'Application updated successfully. Notification email sent.'
        : 'Application updated, but email notification could not be sent.',
    });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ── 5. Manual ATS re-score ─────────────────────────────────────────────────
exports.atsScore = async (req, res) => {
  try {
    const app = await Application.findById(req.params.id)
      .populate('job')
      .populate('applicant', 'name skills resumeHeadline experienceLevel');

    if (!app) return res.status(404).json({ message: 'Application not found.' });
    if (String(app.job.client) !== String(req.user._id))
      return res.status(403).json({ message: 'Not authorized.' });

    const result = scoreApplicant(app.applicant, app.job, app.resumeSummary || '', app.coverLetter || '');
    app.atsScore    = result.score;
    app.atsAnalysis = JSON.stringify(result);
    app.aiScore     = result.score;
    app.aiAnalysis  = JSON.stringify(result);
    await app.save();

    res.json({ ...app.toObject(), parsedAnalysis: result });
  } catch (err) { res.status(500).json({ message: err.message }); }
};