const jwt    = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const User     = require('../models/User');
const OTPToken = require('../models/OTPToken');
const { uploadBuffer, deleteFile } = require('../utils/cloudinary');
const { sendOTPEmail } = require('../utils/emailService');

const generateToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });

const safeUser = (user) => ({
  id: user._id, name: user.name, email: user.email, role: user.role,
  skills: user.skills, resumeHeadline: user.resumeHeadline,
  company: user.company, companyWebsite: user.companyWebsite,
  avatar: user.avatar, suspended: user.suspended,
  unreadNotifications: (user.notifications || []).filter(n => !n.read).length,
});

const validatePasswordStrength = (pw) => {
  if (pw.length < 8)                   return 'Password must be at least 8 characters.';
  if (!/[A-Z]/.test(pw))               return 'Must contain at least one uppercase letter.';
  if (!/[a-z]/.test(pw))               return 'Must contain at least one lowercase letter.';
  if (!/[0-9]/.test(pw))               return 'Must contain at least one number.';
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?`~]/.test(pw))
                                        return 'Must contain at least one special character.';
  return null;
};

// ── Helper: push an in-app notification to a user ─────────────────────────
const pushNotification = async (userId, message, type = 'info', link = '', io = null) => {
  try {
    const user = await User.findById(userId);
    if (!user) return;
    const notif = { message, type, link, read: false, createdAt: new Date() };
    // Keep max 50 notifications
    user.notifications.unshift(notif);
    if (user.notifications.length > 50) user.notifications = user.notifications.slice(0, 50);
    await user.save();
    // Real-time push via Socket.IO
    if (io) {
      io.to(`user_${userId}`).emit('notification', {
        ...notif,
        _id: user.notifications[0]._id,
        unreadCount: user.notifications.filter(n => !n.read).length,
      });
    }
  } catch (err) {
    console.error('[pushNotification] error:', err.message);
  }
};
exports.pushNotification = pushNotification;

// ── OTP helper ────────────────────────────────────────────────────────────
const createOTP = async (email, type, pendingUser = null) => {
  // Remove existing OTPs for same email+type
  await OTPToken.deleteMany({ email: email.toLowerCase(), type });
  const otp    = String(Math.floor(100000 + Math.random() * 900000)); // 6-digit
  const salt   = await bcrypt.genSalt(10);
  const otpHash= await bcrypt.hash(otp, salt);
  const expires= new Date(Date.now() + 10 * 60 * 1000); // 10 min

  await OTPToken.create({ email: email.toLowerCase(), otpHash, type, pendingUser, expiresAt: expires });
  return otp; // return plain for emailing — never stored plain
};

// ── 1. Register: send OTP instead of immediately creating account ─────────
exports.register = async (req, res) => {
  try {
    const { name, email, password, role, company, companyWebsite, skills, resumeHeadline } = req.body;

    if (await User.findOne({ email: email.toLowerCase() }))
      return res.status(400).json({ message: 'Email already registered.' });

    const strengthErr = validatePasswordStrength(password);
    if (strengthErr) return res.status(400).json({ message: strengthErr });

    // Throttle: only 3 OTP requests per email per hour
    const recent = await OTPToken.countDocuments({
      email: email.toLowerCase(), type: 'registration',
      createdAt: { $gte: new Date(Date.now() - 60 * 60 * 1000) },
    });
    if (recent >= 3)
      return res.status(429).json({ message: 'Too many OTP requests. Try again in an hour.' });

    const pendingUser = { name, password, role, company, companyWebsite,
      skills: typeof skills === 'string' ? skills.split(',').map(s => s.trim()).filter(Boolean) : (skills || []),
      resumeHeadline };

    const otp = await createOTP(email, 'registration', pendingUser);
    const { sent } = await sendOTPEmail({ toEmail: email, userName: name, otp, type: 'registration' });

    if (!sent) return res.status(500).json({ message: 'Could not send verification email. Try again.' });

    res.json({ message: 'OTP sent. Check your email.', email });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ── 2. Verify registration OTP → create account + auto-login ─────────────
exports.verifyRegistrationOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;
    const record = await OTPToken.findOne({
      email: email.toLowerCase(), type: 'registration', used: false,
    });

    if (!record || record.expiresAt < new Date())
      return res.status(400).json({ message: 'OTP expired or not found. Request a new one.' });

    // Brute-force guard
    if (record.attempts >= 5) {
      await record.deleteOne();
      return res.status(400).json({ message: 'Too many wrong attempts. Request a new OTP.' });
    }

    const match = await record.verifyOTP(otp);
    if (!match) {
      record.attempts += 1;
      await record.save();
      return res.status(400).json({ message: `Incorrect OTP. ${5 - record.attempts} attempts remaining.` });
    }

    const p = record.pendingUser;
    // Check duplicate again (race condition guard)
    if (await User.findOne({ email: email.toLowerCase() }))
      return res.status(400).json({ message: 'Account already exists. Please login.' });

    const user = await User.create({
      name: p.name, email: email.toLowerCase(), password: p.password,
      role: p.role, company: p.company, companyWebsite: p.companyWebsite,
      skills: p.skills || [], resumeHeadline: p.resumeHeadline,
    });
    await record.deleteOne();

    res.status(201).json({ token: generateToken(user._id), user: safeUser(user) });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ── 3. Resend registration OTP ────────────────────────────────────────────
exports.resendRegistrationOTP = async (req, res) => {
  try {
    const { email } = req.body;
    const existing = await OTPToken.findOne({ email: email.toLowerCase(), type: 'registration' });
    if (!existing)
      return res.status(400).json({ message: 'No pending registration found. Please register again.' });

    // Cooldown: 60 seconds
    const age = (Date.now() - new Date(existing.createdAt).getTime()) / 1000;
    if (age < 60)
      return res.status(429).json({ message: `Please wait ${Math.ceil(60 - age)}s before resending.` });

    const otp = await createOTP(email, 'registration', existing.pendingUser);
    await sendOTPEmail({ toEmail: email, userName: existing.pendingUser?.name, otp, type: 'registration' });

    res.json({ message: 'OTP resent.' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ── 4. Login ──────────────────────────────────────────────────────────────
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user || !(await user.matchPassword(password)))
      return res.status(401).json({ message: 'Invalid credentials.' });
    if (user.suspended)
      return res.status(403).json({ message: 'Your account has been suspended. Contact support.' });
    res.json({ token: generateToken(user._id), user: safeUser(user) });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ── 5. Get me ─────────────────────────────────────────────────────────────
exports.getMe = async (req, res) => {
  const user = await User.findById(req.user._id);
  res.json(safeUser(user));
};

// ── 6. Update profile ─────────────────────────────────────────────────────
exports.updateProfile = async (req, res) => {
  try {
    const { name, skills, resumeHeadline, company, companyWebsite } = req.body;
    const updates = { skills, resumeHeadline, company, companyWebsite };
    if (name) updates.name = name;
    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true });
    res.json(safeUser(user));
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ── 7. Change password ────────────────────────────────────────────────────
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id);
    if (!(await user.matchPassword(currentPassword)))
      return res.status(400).json({ message: 'Current password is incorrect.' });
    const strengthErr = validatePasswordStrength(newPassword);
    if (strengthErr) return res.status(400).json({ message: strengthErr });
    if (await user.isPasswordReused(newPassword))
      return res.status(400).json({ message: 'Cannot reuse one of your last 5 passwords.' });
    // Save old hash to history
    user.passwordHistory = [user.password, ...(user.passwordHistory || [])].slice(0, 5);
    user.password = newPassword;
    await user.save();
    res.json({ message: 'Password changed successfully.' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ── 8. Upload avatar (Cloudinary) ─────────────────────────────────────────
exports.uploadAvatar = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No file provided.' });
    const user = await User.findById(req.user._id);
    // Delete previous avatar
    if (user.avatarPublicId) await deleteFile(user.avatarPublicId, 'image');
    const { url, publicId } = await uploadBuffer(req.file.buffer, 'avatars', {
      transformation: [{ width: 400, height: 400, crop: 'fill', gravity: 'face', quality: 'auto' }],
      resource_type: 'image',
    });
    user.avatar = url;
    user.avatarPublicId = publicId;
    await user.save();
    res.json({ avatar: url });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ── 9. Notifications ──────────────────────────────────────────────────────
exports.getNotifications = async (req, res) => {
  const user = await User.findById(req.user._id);
  res.json(user.notifications || []);
};
exports.markNotificationsRead = async (req, res) => {
  await User.findByIdAndUpdate(req.user._id, { $set: { 'notifications.$[].read': true } });
  res.json({ message: 'Marked all read.' });
};
exports.clearNotifications = async (req, res) => {
  await User.findByIdAndUpdate(req.user._id, { $set: { notifications: [] } });
  res.json({ message: 'Cleared.' });
};

// ── 10. Forgot password → send OTP ────────────────────────────────────────
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() });
    // Always return 200 to not expose whether email exists
    if (!user) return res.json({ message: 'If that email is registered, an OTP has been sent.' });

    // Rate limit: 3 per hour
    const recent = await OTPToken.countDocuments({
      email: email.toLowerCase(), type: 'password_reset',
      createdAt: { $gte: new Date(Date.now() - 60 * 60 * 1000) },
    });
    if (recent >= 3)
      return res.status(429).json({ message: 'Too many reset requests. Try again in an hour.' });

    const otp = await createOTP(email, 'password_reset');
    await sendOTPEmail({ toEmail: email, userName: user.name, otp, type: 'password_reset' });

    res.json({ message: 'If that email is registered, an OTP has been sent.' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ── 11. Reset password ────────────────────────────────────────────────────
exports.resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword, confirmPassword } = req.body;
    if (newPassword !== confirmPassword)
      return res.status(400).json({ message: 'Passwords do not match.' });

    const strengthErr = validatePasswordStrength(newPassword);
    if (strengthErr) return res.status(400).json({ message: strengthErr });

    const record = await OTPToken.findOne({
      email: email.toLowerCase(), type: 'password_reset', used: false,
    });
    if (!record || record.expiresAt < new Date())
      return res.status(400).json({ message: 'OTP expired or not found. Request a new one.' });

    if (record.attempts >= 5) {
      await record.deleteOne();
      return res.status(400).json({ message: 'Too many wrong attempts. Request a new OTP.' });
    }

    const match = await record.verifyOTP(otp);
    if (!match) {
      record.attempts += 1;
      await record.save();
      return res.status(400).json({ message: `Incorrect OTP. ${5 - record.attempts} attempts remaining.` });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(404).json({ message: 'User not found.' });

    if (await user.isPasswordReused(newPassword))
      return res.status(400).json({ message: 'Cannot reuse one of your last 5 passwords.' });

    user.passwordHistory = [user.password, ...(user.passwordHistory || [])].slice(0, 5);
    user.password = newPassword;
    await user.save();
    await record.deleteOne();

    res.json({ message: 'Password reset successfully. Please login.' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};