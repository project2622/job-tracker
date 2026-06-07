const mongoose = require('mongoose');

const jobPostingSchema = new mongoose.Schema({
  client:           { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title:            { type: String, required: true },
  department:       { type: String, required: true },
  company:          { type: String, required: true },
  location:         { type: String },
  jobType:          { type: String, enum: ['full-time','part-time','contract','internship'], default: 'full-time' },
  description:      { type: String, required: true },
  requiredSkills:   [{ type: String }],
  niceToHaveSkills: [{ type: String }],
  experienceLevel:  { type: String, enum: ['entry','mid','senior'], default: 'mid' },
  salary:           { type: String },
  deadline:         { type: Date },
  isActive:         { type: Boolean, default: true },
}, { timestamps: true });

// Text index for keyword search
jobPostingSchema.index(
  { title: 'text', company: 'text', description: 'text', department: 'text', requiredSkills: 'text' },
  { weights: { title: 10, company: 5, requiredSkills: 8, department: 3, description: 1 } }
);

module.exports = mongoose.model('JobPosting', jobPostingSchema);