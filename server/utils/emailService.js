const nodemailer = require('nodemailer');

// ── Transporter ─────────────────────────────────────────────────────────────
const createTransporter = () =>
  nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS, // Gmail App Password (16 digits)
    },
  });

// ── Shared brand wrappers ────────────────────────────────────────────────────
const brandHeader = `
<div style="background:linear-gradient(135deg,#7C3AED,#A855F7);padding:28px 32px;border-radius:14px 14px 0 0;text-align:center;">
  <span style="font-size:1.5rem;font-weight:900;color:#fff;letter-spacing:-0.5px;">✦ JobTracker Pro</span>
</div>`;

const brandFooter = `
<div style="background:#0D1117;border-radius:0 0 14px 14px;padding:18px 32px;text-align:center;border-top:1px solid #21262D;">
  <p style="color:#6B7280;font-size:0.75rem;margin:0;">
    You're receiving this because you have a JobTracker Pro account.<br/>
    © ${new Date().getFullYear()} JobTracker Pro. All rights reserved.
  </p>
</div>`;

const wrap = (body) => `<!DOCTYPE html><html><head><meta charset="UTF-8"/></head>
<body style="margin:0;padding:24px 0;background:#060B14;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
<div style="max-width:560px;margin:0 auto;border-radius:14px;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,0.5);border:1px solid #21262D;">
  ${brandHeader}
  <div style="background:#0D1117;padding:32px;">${body}</div>
  ${brandFooter}
</div></body></html>`;

// ── Status helpers ───────────────────────────────────────────────────────────
const STATUS_COLORS = {
  applied:             '#4F8EF7',
  shortlisted:         '#A855F7',
  interview_scheduled: '#F59E0B',
  interview_completed: '#10B981',
  selected:            '#06D6A0',
  rejected:            '#EF4444',
};
const STATUS_LABELS = {
  applied:             'Applied',
  shortlisted:         'Shortlisted 🌟',
  interview_scheduled: 'Interview Scheduled 📅',
  interview_completed: 'Interview Completed 🤝',
  selected:            'Selected 🎉',
  rejected:            'Not Selected',
};

const badge = (s) => {
  const c = STATUS_COLORS[s] || '#6B7280';
  const l = STATUS_LABELS[s] || s;
  return `<span style="display:inline-block;padding:5px 16px;border-radius:9999px;font-size:0.82rem;font-weight:700;background:${c}22;color:${c};border:1px solid ${c}55;">${l}</span>`;
};

// ── 1. Application status update email ──────────────────────────────────────
const sendStatusUpdateEmail = async ({ toEmail, userName, jobTitle, company, previousStatus, newStatus }) => {
  try {
    const isGood = ['shortlisted','interview_scheduled','interview_completed','selected'].includes(newStatus);
    const encourage = isGood
      ? `<p style="color:#D1FAE5;background:rgba(16,185,129,0.08);border:1px solid rgba(16,185,129,0.2);border-radius:10px;padding:14px 18px;font-size:0.88rem;line-height:1.6;">
           🎉 Congratulations! Keep the momentum — review the role and prepare accordingly.
         </p>`
      : newStatus === 'rejected'
      ? `<p style="color:#FCA5A5;background:rgba(239,68,68,0.06);border:1px solid rgba(239,68,68,0.15);border-radius:10px;padding:14px 18px;font-size:0.88rem;line-height:1.6;">
           Don't be discouraged — every application teaches you something. Keep applying! 💪
         </p>`
      : '';

    const html = wrap(`
      <p style="color:#9CA3AF;font-size:0.78rem;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;margin:0 0 8px;">Application Update</p>
      <h2 style="color:#F0F6FC;font-size:1.35rem;font-weight:800;margin:0 0 6px;">Hello, ${userName}!</h2>
      <p style="color:#8B949E;font-size:0.88rem;margin:0 0 22px;">Your application status has been updated.</p>

      <div style="background:#161B22;border:1px solid #21262D;border-radius:12px;padding:18px 20px;margin-bottom:20px;">
        <p style="color:#9CA3AF;font-size:0.72rem;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;margin:0 0 4px;">Position</p>
        <p style="color:#F0F6FC;font-size:1rem;font-weight:800;margin:0 0 2px;">${jobTitle}</p>
        <p style="color:#6B7280;font-size:0.83rem;margin:0;">${company}</p>
      </div>

      <div style="display:flex;gap:10px;margin-bottom:20px;flex-wrap:wrap;">
        <div style="flex:1;min-width:170px;background:#161B22;border:1px solid #21262D;border-radius:10px;padding:14px 16px;">
          <p style="color:#6B7280;font-size:0.7rem;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;margin:0 0 8px;">Previous</p>
          ${badge(previousStatus)}
        </div>
        <div style="flex:1;min-width:170px;background:#161B22;border:1px solid ${STATUS_COLORS[newStatus] || '#21262D'}33;border-radius:10px;padding:14px 16px;">
          <p style="color:#6B7280;font-size:0.7rem;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;margin:0 0 8px;">New Status</p>
          ${badge(newStatus)}
        </div>
      </div>

      ${encourage}
      <p style="color:#6B7280;font-size:0.75rem;margin:16px 0 0;">
        Updated on ${new Date().toLocaleString('en-IN', { dateStyle:'full', timeStyle:'short' })}
      </p>
    `);

    await createTransporter().sendMail({
      from: `"JobTracker Pro" <${process.env.EMAIL_USER}>`,
      to:   toEmail,
      subject: `Application Update — ${jobTitle} at ${company}`,
      html,
    });

    return { sent: true };
  } catch (err) {
    console.error('[Email] sendStatusUpdateEmail:', err.message);
    return { sent: false, error: err.message };
  }
};

// ── 2. OTP email (registration + forgot-password) ────────────────────────────
const sendOTPEmail = async ({ toEmail, userName, otp, type }) => {
  try {
    const isReg   = type === 'registration';
    const subject = isReg
      ? 'Verify Your JobTracker Account'
      : 'Reset Your JobTracker Password';
    const subtext = isReg
      ? 'Use the code below to verify your email and complete registration.'
      : 'Use the code below to reset your JobTracker Pro password.';

    const html = wrap(`
      <p style="color:#9CA3AF;font-size:0.78rem;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;margin:0 0 8px;">
        ${isReg ? 'Account Verification' : 'Password Reset'}
      </p>
      <h2 style="color:#F0F6FC;font-size:1.35rem;font-weight:800;margin:0 0 6px;">Hello, ${userName || 'there'}!</h2>
      <p style="color:#8B949E;font-size:0.88rem;margin:0 0 26px;">${subtext}</p>

      <div style="background:linear-gradient(135deg,rgba(124,58,237,0.15),rgba(168,85,247,0.08));border:1px solid rgba(124,58,237,0.3);border-radius:14px;padding:28px;text-align:center;margin-bottom:22px;">
        <p style="color:#C4B5FD;font-size:0.75rem;font-weight:700;text-transform:uppercase;letter-spacing:0.12em;margin:0 0 12px;">One-Time Code</p>
        <div style="font-size:2.6rem;font-weight:900;color:#F0F6FC;letter-spacing:0.25em;font-family:'Courier New',monospace;text-shadow:0 0 20px rgba(124,58,237,0.4);">
          ${otp}
        </div>
        <p style="color:#6B7280;font-size:0.78rem;margin:12px 0 0;">
          ⏱ Expires in <strong style="color:#FCD34D;">10 minutes</strong>
        </p>
      </div>

      <div style="background:rgba(245,158,11,0.06);border:1px solid rgba(245,158,11,0.2);border-radius:10px;padding:14px 18px;">
        <p style="color:#FCD34D;font-size:0.82rem;font-weight:700;margin:0 0 4px;">🔐 Security Notice</p>
        <p style="color:#9CA3AF;font-size:0.78rem;margin:0;line-height:1.6;">
          Never share this code with anyone. JobTracker Pro will never ask for your OTP.<br/>
          If you didn't request this, please ignore this email.
        </p>
      </div>
    `);

    await createTransporter().sendMail({
      from:    `"JobTracker Pro" <${process.env.EMAIL_USER}>`,
      to:      toEmail,
      subject,
      html,
    });

    return { sent: true };
  } catch (err) {
    console.error('[Email] sendOTPEmail:', err.message);
    return { sent: false, error: err.message };
  }
};

module.exports = { sendStatusUpdateEmail, sendOTPEmail };