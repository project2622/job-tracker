import React, { useState, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import api from '../api/axios';
import { useTheme } from '../context/ThemeContext';

const strengthOf = pw => {
  if (!pw) return { s:0, label:'', color:'' };
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[A-Z]/.test(pw)) s++;
  if (/[a-z]/.test(pw)) s++;
  if (/[0-9]/.test(pw)) s++;
  if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>/?`~]/.test(pw)) s++;
  const m = [
    { label:'Very Weak', color:'#EF4444' }, { label:'Weak', color:'#F97316' },
    { label:'Fair', color:'#F59E0B' }, { label:'Good', color:'#10B981' },
    { label:'Strong', color:'#10B981' }, { label:'Very Strong', color:'#06D6A0' },
  ];
  return { s, ...m[s] };
};

export default function ResetPasswordPage() {
  const location = useLocation();
  const navigate  = useNavigate();
  const { theme, toggle } = useTheme();

  const prefillEmail = location.state?.email || '';
  const [email,    setEmail]   = useState(prefillEmail);
  const [otp,      setOtp]     = useState(['', '', '', '', '', '']);
  const [newPw,    setNewPw]   = useState('');
  const [confPw,   setConfPw]  = useState('');
  const [showPw,   setShowPw]  = useState(false);
  const [loading,  setLoading] = useState(false);
  const [error,    setError]   = useState('');
  const [success,  setSuccess] = useState(false);
  const inputRefs = useRef([]);
  const str = strengthOf(newPw);

  const handleOtp = (val, idx) => {
    if (!/^\d*$/.test(val)) return;
    const next = [...otp]; next[idx] = val.slice(-1); setOtp(next);
    if (val && idx < 5) inputRefs.current[idx + 1]?.focus();
  };
  const handleOtpKey = (e, idx) => {
    if (e.key === 'Backspace' && !otp[idx] && idx > 0) inputRefs.current[idx - 1]?.focus();
  };
  const handlePaste = (e) => {
    const p = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (p.length === 6) { setOtp(p.split('')); inputRefs.current[5]?.focus(); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const code = otp.join('');
    if (code.length !== 6) { setError('Enter the complete 6-digit code.'); return; }
    if (newPw !== confPw)  { setError('Passwords do not match.'); return; }
    if (str.s < 4)         { setError('Password is too weak.'); return; }
    setLoading(true); setError('');
    try {
      await api.post('/auth/reset-password', { email, otp: code, newPassword: newPw, confirmPassword: confPw });
      setSuccess(true);
      setTimeout(() => navigate('/login'), 2000);
    } catch (err) {
      setError(err.response?.data?.message || 'Reset failed. Try again.');
      setOtp(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } finally { setLoading(false); }
  };

  return (
    <div style={{ minHeight:'100vh', background:'var(--bg)', display:'flex', flexDirection:'column',
      alignItems:'center', justifyContent:'center', padding:'2rem 1rem', position:'relative' }}>
      <div style={{ position:'fixed', width:480, height:480, borderRadius:'50%',
        background:'radial-gradient(circle,rgba(124,58,237,0.1) 0%,transparent 70%)',
        bottom:-180, left:-180, pointerEvents:'none' }} />
      <button className="theme-toggle" onClick={toggle}
        style={{ position:'absolute', top:'1.25rem', right:'1.25rem', zIndex:10 }}>
        {theme==='dark' ? '☀️' : '🌙'}
      </button>

      <div style={{ display:'flex', alignItems:'center', gap:'0.6rem', marginBottom:'2rem' }}>
        <div style={{ width:38, height:38, borderRadius:'50%', background:'linear-gradient(135deg,#7C3AED,#A855F7)',
          display:'flex', alignItems:'center', justifyContent:'center', fontSize:'1.1rem',
          boxShadow:'0 0 16px rgba(124,58,237,0.5)' }}>✦</div>
        <span style={{ fontWeight:800, fontSize:'1.15rem', color:'var(--text)' }}>JobTracker Pro</span>
      </div>

      <div className="auth-page-card">
        {success ? (
          <div style={{ textAlign:'center', padding:'1rem 0' }}>
            <div style={{ fontSize:'3rem', marginBottom:'1rem' }}>✅</div>
            <h2 style={{ fontSize:'1.4rem', fontWeight:800, marginBottom:'0.5rem', color:'#10B981' }}>Password Reset!</h2>
            <p style={{ color:'var(--muted)', fontSize:'0.88rem' }}>Redirecting to login…</p>
          </div>
        ) : (
          <>
            <div style={{ fontSize:'2rem', marginBottom:'0.75rem', textAlign:'center' }}>🔑</div>
            <h2 style={{ fontSize:'1.5rem', fontWeight:800, marginBottom:'0.35rem', textAlign:'center' }}>Reset Password</h2>
            <p style={{ color:'var(--muted)', fontSize:'0.875rem', marginBottom:'1.5rem', textAlign:'center' }}>
              Enter the code sent to your email and set a new password.
            </p>

            {error && (
              <div style={{ background:'rgba(239,68,68,0.1)', border:'1px solid rgba(239,68,68,0.25)',
                borderRadius:12, padding:'0.7rem 1rem', marginBottom:'1.25rem',
                fontSize:'0.83rem', color:'#FCA5A5' }}>
                ⚠️ {error}
              </div>
            )}

            <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:'1.1rem' }}>
              {!prefillEmail && (
                <div>
                  <p className="hl-label">Email</p>
                  <div className="hl-input-wrap">
                    <span className="hl-input-icon">✉</span>
                    <input className="hl-input" type="email" value={email}
                      onChange={e => setEmail(e.target.value)} placeholder="you@email.com" required />
                  </div>
                </div>
              )}

              <div>
                <p className="hl-label">Verification Code</p>
                <div style={{ display:'flex', gap:'0.4rem', justifyContent:'center', marginTop:'0.5rem' }}
                  onPaste={handlePaste}>
                  {otp.map((d, i) => (
                    <input key={i} ref={el => inputRefs.current[i] = el}
                      className={`otp-input${d?' filled':''}${error?' error':''}`}
                      type="text" inputMode="numeric" maxLength={1} value={d}
                      onChange={e => handleOtp(e.target.value, i)}
                      onKeyDown={e => handleOtpKey(e, i)} />
                  ))}
                </div>
              </div>

              <div>
                <p className="hl-label">New Password</p>
                <div className="hl-input-wrap">
                  <span className="hl-input-icon">🔒</span>
                  <input className="hl-input" type={showPw?'text':'password'} value={newPw}
                    onChange={e => setNewPw(e.target.value)} placeholder="Min 8 chars + special char"
                    required style={{ paddingRight:'3rem' }} />
                  <button type="button" className="hl-input-icon-right" onClick={() => setShowPw(v => !v)}>
                    {showPw?'🙈':'👁️'}
                  </button>
                </div>
                {newPw && (
                  <div style={{ marginTop:'0.4rem' }}>
                    <div className="pw-bar" style={{ width:`${(str.s/5)*100}%`, background:str.color }} />
                    <p style={{ fontSize:'0.7rem', color:str.color, marginTop:'0.2rem', fontWeight:600 }}>{str.label}</p>
                  </div>
                )}
              </div>

              <div>
                <p className="hl-label">Confirm Password</p>
                <div className="hl-input-wrap">
                  <span className="hl-input-icon">🔒</span>
                  <input className="hl-input" type="password" value={confPw}
                    onChange={e => setConfPw(e.target.value)} placeholder="Re-enter password" required />
                </div>
                {confPw && newPw !== confPw && (
                  <p style={{ fontSize:'0.72rem', color:'#FCA5A5', marginTop:'0.25rem' }}>Passwords don't match</p>
                )}
              </div>

              <button type="submit" className="hl-btn hl-btn-primary"
                disabled={loading} style={{ width:'100%', padding:'0.82rem', fontSize:'0.95rem' }}>
                {loading ? <><span className="spinner" /> Resetting…</> : 'Reset Password →'}
              </button>
            </form>

            <p style={{ textAlign:'center', marginTop:'1.25rem', fontSize:'0.875rem', color:'var(--muted)' }}>
              <Link to="/forgot-password" style={{ color:'var(--accent2)', fontWeight:600, textDecoration:'none' }}>
                ← Request a new code
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}