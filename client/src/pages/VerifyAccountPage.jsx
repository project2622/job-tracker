import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth }  from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const RESEND_COOLDOWN = 60;

export default function VerifyAccountPage() {
  const location = useLocation();
  const navigate  = useNavigate();
  const { login } = useAuth();
  const { theme, toggle } = useTheme();

  const email = location.state?.email || '';
  const [otp,     setOtp]     = useState(['', '', '', '', '', '']);
  const [error,   setError]   = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [timer,   setTimer]   = useState(RESEND_COOLDOWN);
  const [resending,setResend] = useState(false);
  const inputRefs = useRef([]);

  // Redirect if no email
  useEffect(() => { if (!email) navigate('/register', { replace: true }); }, [email]);

  // Countdown timer
  useEffect(() => {
    if (timer <= 0) return;
    const t = setTimeout(() => setTimer(p => p - 1), 1000);
    return () => clearTimeout(t);
  }, [timer]);

  const handleInput = (val, idx) => {
    if (!/^\d*$/.test(val)) return;
    const next = [...otp];
    next[idx] = val.slice(-1);
    setOtp(next);
    setError('');
    if (val && idx < 5) inputRefs.current[idx + 1]?.focus();
  };

  const handleKeyDown = (e, idx) => {
    if (e.key === 'Backspace' && !otp[idx] && idx > 0) {
      inputRefs.current[idx - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted.length === 6) {
      setOtp(pasted.split(''));
      inputRefs.current[5]?.focus();
    }
  };

  const handleVerify = async () => {
    const code = otp.join('');
    if (code.length !== 6) { setError('Please enter the complete 6-digit code.'); return; }
    setLoading(true); setError('');
    try {
      const { data } = await api.post('/auth/verify-registration-otp', { email, otp: code });
      setSuccess(true);
      login(data.user, data.token);
      setTimeout(() => navigate(data.user.role === 'client' ? '/client' : '/user'), 1200);
    } catch (err) {
      setError(err.response?.data?.message || 'Incorrect OTP. Try again.');
      setOtp(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } finally { setLoading(false); }
  };

  const handleResend = async () => {
    setResend(true); setError('');
    try {
      await api.post('/auth/resend-registration-otp', { email });
      setTimer(RESEND_COOLDOWN);
      setOtp(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not resend OTP.');
    } finally { setResend(false); }
  };

  return (
    <div style={{ minHeight:'100vh', background:'var(--bg)', display:'flex', flexDirection:'column',
      alignItems:'center', justifyContent:'center', padding:'2rem 1rem', position:'relative' }}>
      <div style={{ position:'fixed', width:500, height:500, borderRadius:'50%',
        background:'radial-gradient(circle,rgba(124,58,237,0.12) 0%,transparent 70%)',
        top:-200, left:-200, pointerEvents:'none' }} />
      <button className="theme-toggle" onClick={toggle}
        style={{ position:'absolute', top:'1.25rem', right:'1.25rem', zIndex:10 }}>
        {theme==='dark' ? '☀️' : '🌙'}
      </button>

      <div style={{ display:'flex', alignItems:'center', gap:'0.6rem', marginBottom:'2rem' }}>
        <div style={{ width:38, height:38, borderRadius:'50%', background:'linear-gradient(135deg,#7C3AED,#A855F7)',
          display:'flex', alignItems:'center', justifyContent:'center', fontSize:'1.1rem', boxShadow:'0 0 16px rgba(124,58,237,0.5)' }}>✦</div>
        <span style={{ fontWeight:800, fontSize:'1.15rem', color:'var(--text)' }}>JobTracker Pro</span>
      </div>

      <div className="auth-page-card" style={{ textAlign:'center' }}>
        {success ? (
          <div style={{ padding:'1rem 0' }}>
            <div style={{ fontSize:'3rem', marginBottom:'1rem' }}>🎉</div>
            <h2 style={{ fontSize:'1.4rem', fontWeight:800, marginBottom:'0.5rem', color:'#10B981' }}>Account Verified!</h2>
            <p style={{ color:'var(--muted)', fontSize:'0.88rem' }}>Redirecting to your dashboard…</p>
          </div>
        ) : (
          <>
            <div style={{ fontSize:'2.5rem', marginBottom:'1rem' }}>📧</div>
            <h2 style={{ fontSize:'1.5rem', fontWeight:800, marginBottom:'0.4rem' }}>Verify your email</h2>
            <p style={{ color:'var(--muted)', fontSize:'0.875rem', marginBottom:'0.5rem' }}>
              We sent a 6-digit code to
            </p>
            <p style={{ color:'var(--accent2)', fontWeight:700, fontSize:'0.9rem', marginBottom:'1.75rem' }}>
              {email}
            </p>

            {error && (
              <div style={{ background:'rgba(239,68,68,0.1)', border:'1px solid rgba(239,68,68,0.25)',
                borderRadius:12, padding:'0.65rem 1rem', marginBottom:'1.25rem',
                fontSize:'0.82rem', color:'#FCA5A5' }}>
                ⚠️ {error}
              </div>
            )}

            {/* OTP boxes */}
            <div style={{ display:'flex', gap:'0.5rem', justifyContent:'center', marginBottom:'1.5rem' }}
              onPaste={handlePaste}>
              {otp.map((digit, i) => (
                <input
                  key={i}
                  ref={el => (inputRefs.current[i] = el)}
                  className={`otp-input${digit ? ' filled' : ''}${error ? ' error' : ''}`}
                  type="text" inputMode="numeric" maxLength={1}
                  value={digit}
                  onChange={e => handleInput(e.target.value, i)}
                  onKeyDown={e => handleKeyDown(e, i)}
                  autoFocus={i === 0}
                />
              ))}
            </div>

            <button className="hl-btn hl-btn-primary" onClick={handleVerify}
              disabled={loading || otp.join('').length !== 6}
              style={{ width:'100%', padding:'0.82rem', fontSize:'0.95rem', marginBottom:'0.5rem' }}>
              {loading ? <><span className="spinner" /> Verifying…</> : 'Verify & Continue →'}
            </button>

            <div className="resend-timer">
              {timer > 0
                ? <>Resend code in <strong>{timer}s</strong></>
                : (
                  <button onClick={handleResend} disabled={resending}
                    style={{ background:'none', border:'none', color:'var(--accent2)',
                      fontWeight:700, cursor:'pointer', fontSize:'0.82rem' }}>
                    {resending ? 'Sending…' : 'Resend OTP'}
                  </button>
                )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}