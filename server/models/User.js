const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');

const notificationSchema = new mongoose.Schema({
  message:   { type: String, required: true },
  type:      { type: String, enum: ['application_received','status_changed','info'], default: 'info' },
  read:      { type: Boolean, default: false },
  link:      { type: String },
  createdAt: { type: Date, default: Date.now },
}, { _id: true });

const userSchema = new mongoose.Schema({
  name:     { type: String, required: true },
  email:    { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role:     { type: String, enum: ['user', 'client', 'admin'], required: true },

  // Profile
  avatar:          { type: String },   // Cloudinary secure URL
  avatarPublicId:  { type: String },   // Cloudinary public_id for deletion

  // Job-seeker fields
  skills:          [{ type: String }],
  resumeHeadline:  { type: String },
  experienceLevel: { type: String, enum: ['entry', 'mid', 'senior'] },

  // Recruiter fields
  company:         { type: String },
  companyWebsite:  { type: String },

  // Security
  passwordHistory: [{ type: String }],   // last 5 bcrypt hashes
  suspended:       { type: Boolean, default: false },

  // In-app notifications (capped at 50)
  notifications:   [notificationSchema],
}, { timestamps: true });

// Hash password before save
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.matchPassword = async function (entered) {
  return bcrypt.compare(entered, this.password);
};

userSchema.methods.isPasswordReused = async function (plain) {
  for (const h of (this.passwordHistory || [])) {
    if (await bcrypt.compare(plain, h)) return true;
  }
  return false;
};

module.exports = mongoose.model('User', userSchema);