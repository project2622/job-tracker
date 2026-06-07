const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');

const otpTokenSchema = new mongoose.Schema({
  email:     { type: String, required: true, lowercase: true },
  otpHash:   { type: String, required: true },
  type:      { type: String, enum: ['registration', 'password_reset'], required: true },
  // For registration: store pending user data so we create account only after verification
  pendingUser: {
    name:            String,
    password:        String,   // plain — hashed on User creation
    role:            String,
    company:         String,
    companyWebsite:  String,
    skills:          [String],
    resumeHeadline:  String,
  },
  used:      { type: Boolean, default: false },
  expiresAt: { type: Date,    required: true },
  attempts:  { type: Number,  default: 0 },   // brute-force guard
}, { timestamps: true });

// Auto-delete expired documents (MongoDB TTL index)
otpTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
// One active OTP per email+type
otpTokenSchema.index({ email: 1, type: 1 });

otpTokenSchema.methods.verifyOTP = async function (plain) {
  return bcrypt.compare(plain, this.otpHash);
};

module.exports = mongoose.model('OTPToken', otpTokenSchema);