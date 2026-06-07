const express = require('express');
const router  = express.Router();
const {
  register, verifyRegistrationOTP, resendRegistrationOTP,
  login, getMe, updateProfile, changePassword, uploadAvatar,
  getNotifications, markNotificationsRead, clearNotifications,
  forgotPassword, resetPassword,
} = require('../controllers/auth.controller');
const protect = require('../middleware/protect');
const upload  = require('../middleware/upload');

// Auth
router.post('/register',                    register);
router.post('/verify-registration-otp',     verifyRegistrationOTP);
router.post('/resend-registration-otp',     resendRegistrationOTP);
router.post('/login',                       login);
router.post('/forgot-password',             forgotPassword);
router.post('/reset-password',              resetPassword);

// Protected profile
router.get   ('/me',              protect, getMe);
router.patch ('/profile',         protect, updateProfile);
router.patch ('/change-password', protect, changePassword);
router.post  ('/upload-avatar',   protect, upload.single('avatar'), uploadAvatar);

// Notifications
router.get   ('/notifications',        protect, getNotifications);
router.patch ('/notifications/read',   protect, markNotificationsRead);
router.delete('/notifications',        protect, clearNotifications);

module.exports = router;