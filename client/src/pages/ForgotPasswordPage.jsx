import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useTheme } from '../context/ThemeContext';

export default function ForgotPasswordPage() {
  const [email,   setEmail]   = useState('');
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');
  const [sent,    setSent]    = useState(false);
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      await api.post('/auth/forgot-password', { email });
      setSent(true);
      // After 2s redirect to reset page with email pre-filled
      setTimeout(() => navigate('/reset-password', { state: { email } }), 2000);
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong. Try again.');
    } finally { setLoading(false); }
  };

  return (
    <div style={{ minHeight:'100vh', background:'var(--bg)', display:'flex', flexDirection:'column',
      alignItems:'center', justifyContent:'center', padding:'2rem 1rem', position:'relative' }}>
      <div style={{ position:'fixed', width:480, height:480, borderRadius:'50%',
        background:'radial-gradient(circle,rgba(124,58,237,0.1) 0%,transparent 70%)',
        top:-180, right:-180, pointerEvents:'none' }} />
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
        {sent ? (
          <div style={{ textAlign:'center', padding:'1rem 0' }}>
            <div style={{ fontSize:'3rem', marginBottom:'1rem' }}>📬</div>
            <h2 style={{ fontSize:'1.4rem', fontWeight:800, marginBottom:'0.5rem', color:'#10B981' }}>Check your inbox!</h2>
            <p style={{ color:'var(--muted)', fontSize:'0.88rem', lineHeight:1.6 }}>
              If <strong style={{ color:'var(--text)' }}>{email}</strong> is registered,<br/>
              a reset code has been sent. Redirecting…
            </p>
          </div>
        ) : (
          <>
            <div style={{ fontSize:'2.2rem', marginBottom:'0.75rem', textAlign:'center' }}>🔐</div>
            <h2 style={{ fontSize:'1.5rem', fontWeight:800, marginBottom:'0.35rem', textAlign:'center' }}>Forgot Password?</h2>
            <p style={{ color:'var(--muted)', fontSize:'0.875rem', marginBottom:'1.75rem', textAlign:'center' }}>
              No worries — we'll send a reset code to your email.
            </p>

            {error && (
              <div style={{ background:'rgba(239,68,68,0.1)', border:'1px solid rgba(239,68,68,0.25)',
                borderRadius:12, padding:'0.7rem 1rem', marginBottom:'1.25rem',
                fontSize:'0.83rem', color:'#FCA5A5' }}>
                ⚠️ {error}
              </div>
            )}

            <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>
              <div>
                <p className="hl-label">Email Address</p>
                <div className="hl-input-wrap">
                  <span className="hl-input-icon">✉</span>
                  <input className="hl-input" type="email" value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="you@email.com" required autoFocus />
                </div>
              </div>
              <button type="submit" className="hl-btn hl-btn-primary"
                disabled={loading} style={{ width:'100%', padding:'0.82rem', fontSize:'0.95rem' }}>
                {loading ? <><span className="spinner" /> Sending OTP…</> : 'Send Reset Code →'}
              </button>
            </form>

            <p style={{ textAlign:'center', marginTop:'1.5rem', fontSize:'0.875rem', color:'var(--muted)' }}>
              Remember it?{' '}
              <Link to="/login" style={{ color:'var(--text)', fontWeight:700, textDecoration:'none' }}>Sign in</Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}