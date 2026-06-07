const mongoose = require('mongoose');

const statusHistorySchema = new mongoose.Schema({
  status:    { type: String },
  note:      { type: String },
  updatedAt: { type: Date, default: Date.now },
}, { _id: false });

const applicationSchema = new mongoose.Schema({
  job:          { type: mongoose.Schema.Types.ObjectId, ref: 'JobPosting', required: true },
  applicant:    { type: mongoose.Schema.Types.ObjectId, ref: 'User',       required: true },
  coverLetter:  { type: String },
  resumeFile:   { type: String },        // Cloudinary secure URL
  resumePublicId:{ type: String },       // Cloudinary public_id for deletion/replacement
  resumeSummary:{ type: String },
  status: {
    type: String,
    enum: ['applied','shortlisted','interview_scheduled','interview_completed','selected','rejected'],
    default: 'applied',
  },
  statusHistory: [statusHistorySchema],
  atsScore:      { type: Number },
  atsAnalysis:   { type: String },
  aiScore:       { type: Number },
  aiAnalysis:    { type: String },
  interviewDate: { type: Date },
  interviewNote: { type: String },
}, { timestamps: true });

module.exports = mongoose.model('Application', applicationSchema);